const CDN_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

export class CloudStore {
  constructor(config) {
    this.config = config;
    this.client = null;
    this.user = null;
  }

  get configured() {
    return Boolean(this.config?.supabaseUrl && this.config?.supabaseAnonKey);
  }

  async connect() {
    if (!this.configured) return false;
    const { createClient } = await import(CDN_URL);
    this.client = createClient(this.config.supabaseUrl, this.config.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    const { data: { session } } = await this.client.auth.getSession();
    if (session?.user) {
      this.user = session.user;
      return true;
    }
    const { data, error } = await this.client.auth.signInAnonymously();
    if (error) throw error;
    this.user = data.user;
    return Boolean(this.user);
  }

  async saveProfile(profile) {
    if (!this.user) return null;
    const payload = {
      id: this.user.id,
      nickname: profile.nickname,
      avatar_url: profile.avatarUrl?.startsWith("http") ? profile.avatarUrl : null,
      player_color: profile.color,
      updated_at: new Date().toISOString(),
    };
    const { data, error } = await this.client.from("profiles").upsert(payload).select().single();
    if (error) throw error;
    return data;
  }

  async loadProfile() {
    if (!this.user) return null;
    const { data, error } = await this.client.from("profiles").select("nickname, avatar_url, player_color").eq("id", this.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  async loadEconomy() {
    if (!this.user) return null;
    const { data, error } = await this.client.from("profiles").select("points, owned_items, equipped_skills, economy_updated_at").eq("id", this.user.id).maybeSingle();
    if (error) throw error;
    return data ? { balance: data.points || 0, owned: data.owned_items || [], equipped: data.equipped_skills || { runner: "", tagger: "" }, updatedAt: data.economy_updated_at || "" } : null;
  }

  async saveEconomy(economy) {
    if (!this.user) return null;
    const { data, error } = await this.client.from("profiles").update({ points: economy.balance, owned_items: economy.owned, equipped_skills: economy.equipped, economy_updated_at: economy.updatedAt }).eq("id", this.user.id).select().single();
    if (error) throw error;
    return data;
  }

  async uploadAvatar(file) {
    if (!this.user) return null;
    const extension = (file.type.split("/")[1] || "webp").replace("jpeg", "jpg");
    const path = `${this.user.id}/avatar.${extension}`;
    const { error } = await this.client.storage.from("avatars").upload(path, file, { cacheControl: "3600", upsert: true, contentType: file.type });
    if (error) throw error;
    const { data } = this.client.storage.from("avatars").getPublicUrl(path);
    return `${data.publicUrl}?v=${Date.now()}`;
  }

  async recordGame(record) {
    if (!this.user) return null;
    const { data, error } = await this.client.from("game_records").insert({
      id: record.id,
      user_id: this.user.id,
      mode: record.mode,
      role: record.role,
      result: record.result,
      score: record.score,
      duration_ms: record.durationMs,
      room_code: record.roomCode || null,
    }).select().single();
    if (error) throw error;
    return data;
  }

  async loadRecords() {
    if (!this.user) return [];
    const { data, error } = await this.client.from("game_records").select("id,mode,role,result,score,duration_ms,room_code,created_at").eq("user_id", this.user.id).order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return (data || []).map((record) => ({
      id: record.id,
      mode: record.mode,
      role: record.role,
      result: record.result,
      score: record.score,
      durationMs: record.duration_ms,
      roomCode: record.room_code || "",
      createdAt: record.created_at,
      synced: true,
    }));
  }

  async leaderboard() {
    const { data, error } = await this.client.from("leaderboard").select("user_id,nickname,avatar_url,player_color,best_score,total_games,escapes").limit(9);
    if (error) throw error;
    return data || [];
  }

  async sendMagicLink(email) {
    if (!this.user) throw new Error("클라우드 연결이 필요합니다.");
    const { error } = await this.client.auth.updateUser({ email }, { emailRedirectTo: window.location.href.split("#")[0] });
    if (error) throw error;
  }

  joinRoom(code, profile, handlers) {
    if (!this.client || !this.user) return null;
    const channel = this.client.channel(`room:${code}`, {
      config: { presence: { key: this.user.id }, broadcast: { self: true } },
    });
    channel
      .on("presence", { event: "sync" }, () => handlers.onPlayers?.(channel.presenceState()))
      .on("broadcast", { event: "game" }, ({ payload }) => handlers.onEvent?.(payload))
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ id: this.user.id, nickname: profile.nickname, avatarUrl: profile.avatarUrl, color: profile.color, joinedAt: Date.now() });
          handlers.onReady?.();
        }
      });
    return {
      id: this.user.id,
      send: (payload) => channel.send({ type: "broadcast", event: "game", payload }),
      leave: () => this.client.removeChannel(channel),
    };
  }
}
