const {
    SlashCommandBuilder,
    EmbedBuilder,
    MessageFlags
} = require("discord.js");

const SEASON = new Date().getFullYear();
const MAX_REQUESTS = 10;
const COOLDOWN_TIME = 60 * 60 * 1000;
const requestHistory = [];
const API_BASE = "https://spaia.jp/baseball/npb/api";

const TEAMS = {
    "巨人": { id: 1, name: "読売ジャイアンツ" },
    "ヤクルト": { id: 2, name: "東京ヤクルトスワローズ" },
    "DeNA": { id: 3, name: "横浜DeNAベイスターズ" },
    "中日": { id: 4, name: "中日ドラゴンズ" },
    "阪神": { id: 5, name: "阪神タイガース" },
    "広島": { id: 6, name: "広島東洋カープ" },
    "西武": { id: 7, name: "埼玉西武ライオンズ" },
    "日本ハム": { id: 8, name: "北海道日本ハムファイターズ" },
    "ロッテ": { id: 9, name: "千葉ロッテマリーンズ" },
    "オリックス": { id: 11, name: "オリックス・バファローズ" },
    "ソフトバンク": { id: 12, name: "福岡ソフトバンクホークス" },
    "楽天": { id: 376, name: "東北楽天ゴールデンイーグルス" }
};

function getToday() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Tokyo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.year}${values.month}${values.day}`;
}

function getValue(object, ...keys) {
    for (const key of keys) {
        const value = object?.[key];
        if (value !== undefined && value !== null && value !== "") return value;
    }
    return null;
}

function getArray(data, ...keys) {
    if (Array.isArray(data)) return data;
    for (const key of keys) {
        if (Array.isArray(data?.[key])) return data[key];
    }
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.result)) return data.result;
    return [];
}

function unwrap(data) {
    if (Array.isArray(data)) return data[0] ?? {};
    return data?.data ?? data?.result ?? data ?? {};
}

async function apiFetch(endpoint, params = {}) {
    const url = new URL(`${API_BASE}/${endpoint}`);
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
    const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error(`SPAIA API ${response.status}: ${endpoint}`);
    return response.json();
}

function gameTeams(game) {
    const homeId = Number(getValue(game, "homeTeamId", "HomeTeamID", "home_team_id", "H_ID"));
    const awayId = Number(getValue(game, "visitorTeamId", "VisitorTeamID", "visitor_team_id", "awayTeamId", "AwayTeamID", "V_ID"));
    return { homeId, awayId };
}

async function getTodayGame(teamId) {
    const data = await apiFetch("games_info_by_date", { gameDate: getToday() });
    return getArray(data, "games", "data", "result").find(game => {
        const { homeId, awayId } = gameTeams(game);
        return homeId === teamId || awayId === teamId;
    }) ?? null;
}

function getGameId(game) {
    return getValue(game, "gameId", "GameID", "gameID", "id");
}

function getPlayerName(player) {
    return String(getValue(player, "PlayerName", "playerName", "Name", "name", "PlayerNameK", "PlayInfo_PlayerName") ?? "不明");
}

function getStatus(game, live, score, overview) {
    const values = [
        getValue(live, "gameStateName", "GameStateName", "TextInfo_Name", "statusName", "status"),
        getValue(score, "gameStateName", "GameStateName", "TextInfo_Name", "statusName", "status"),
        getValue(game, "gameStateName", "GameStateName", "TextInfo_Name", "statusName", "status")
    ].filter(Boolean).map(String);
    const text = values.join(" ");
    if (overview && Object.keys(overview).length) return "試合終了";
    if (/終了|試合終了|ノーゲーム|中止/.test(text) ||
        getValue(game, "WinPitcher", "winPitcher", "win_pitcher", "EndTime", "endTime")) return "試合終了";
    if (/試合中|開催中|進行中/.test(text) ||
        getValue(live, "inning", "Inning", "currentInning") ||
        getValue(score, "inning", "Inning", "currentInning")) return "試合中";
    return "試合開始前";
}

function formatDateTime(game) {
    const date = String(getValue(game, "GameDate", "gameDate", "game_date") ?? getToday());
    const time = String(getValue(game, "StartTime", "startTime", "start_time", "GameTime") ?? "");
    const normalizedTime = time.length === 4 ? `${time.slice(0, 2)}:${time.slice(2)}` : time;
    return `${date.slice(0, 4)}/${date.slice(4, 6)}/${date.slice(6, 8)}${normalizedTime ? ` ${normalizedTime}` : ""}`;
}

function formatMatchup(game) {
    const homeName = getValue(game, "homeTeamName", "HomeTeamName", "home_team_name", "H_NameS");
    const awayName = getValue(game, "visitorTeamName", "VisitorTeamName", "visitor_team_name", "awayTeamName", "AwayTeamName", "V_NameS");
    return `${awayName ?? "ビジター"} vs ${homeName ?? "ホーム"}`;
}

function formatScore(scoreData, game) {
    const score = unwrap(scoreData);
    const homeScore = getValue(score, "homeScore", "HomeScore", "home_score", "H_R");
    const awayScore = getValue(score, "visitorScore", "VisitorScore", "visitor_score", "awayScore", "AwayScore", "V_R");
    if (homeScore === null && awayScore === null) {
        const gameHome = getValue(game, "homeScore", "HomeScore", "H_R");
        const gameAway = getValue(game, "visitorScore", "VisitorScore", "V_R");
        if (gameHome === null && gameAway === null) return "スコア未確定";
        return `**${gameAway ?? 0} - ${gameHome ?? 0}**`;
    }
    return `**${awayScore ?? 0} - ${homeScore ?? 0}**`;
}

function formatInning(data) {
    const source = unwrap(data);
    const inning = getValue(source, "inning", "Inning", "currentInning");
    const half = getValue(source, "TB", "tb", "topBottom", "inningHalf");
    if (inning === null) return null;
    const halfText = half === "T" || half === 1 || half === "1" ? "表" :
        half === "B" || half === 2 || half === "2" ? "裏" : "";
    return `${inning}回${halfText}`;
}

function formatLineup(data, teamId) {
    const players = getArray(data, "members", "players", "lineup", "data", "result");
    return players.filter(player => {
        const id = Number(getValue(player, "teamId", "TeamID", "team_id", "TeamCD"));
        return !id || id === teamId;
    }).sort((a, b) => {
        const aa = Number(getValue(a, "battingOrder", "BattingOrder", "order", "Order") ?? 99);
        const bb = Number(getValue(b, "battingOrder", "BattingOrder", "order", "Order") ?? 99);
        return aa - bb;
    });
}

function formatSeasonStats(player) {
    const avg = getValue(player, "BattingAverage", "battingAverage", "AVG", "avg");
    const hits = getValue(player, "Hit", "Hits", "hit", "hits", "H");
    const hr = getValue(player, "HomeRun", "HomeRuns", "Homerun", "homeRuns", "HR", "hr");
    const rbi = getValue(player, "RBI", "rbi", "RunBattedIn", "runBattedIn");
    return `打率 ${avg ?? "-"} / ${hits ?? "-"}安打 / ${hr ?? "-"}本塁打 / ${rbi ?? "-"}打点`;
}

function playerId(player) {
    return getValue(player, "playerId", "PlayerID", "player_id", "PlayerCD", "PersonInfoID", "personInfoId");
}

function formatLineupField(lineup, batters, limit = 9) {
    if (!lineup.length) return "スタメン情報はまだ公開されていません。";
    return lineup.slice(0, limit).map((player, index) => {
        const id = playerId(player);
        const stats = batters.find(item => id && playerId(item) && String(id) === String(playerId(item))) ??
            batters.find(item => getPlayerName(item) === getPlayerName(player));
        const order = getValue(player, "battingOrder", "BattingOrder", "order", "Order") ?? index + 1;
        const position = getValue(player, "positionName", "PositionName", "position", "守備位置");
        return `**${order}. ${getPlayerName(player)}**${position ? `（${position}）` : ""}\n${stats ? formatSeasonStats(stats) : "今季成績 - "}`;
    }).join("\n");
}

function getPlayText(play) {
    return String(getValue(play, "TextInfo_Bat_Text", "text", "Text", "description", "result", "Result", "PlayInfo_PlayerName") ?? "").trim();
}

function getPlayRows(data) {
    return getArray(data, "data", "result", "plays", "items");
}

function isSubstitution(play) {
    const text = [
        getValue(play, "TextInfo_Name", "gameStateName", "eventName", "typeName"),
        getPlayText(play)
    ].filter(Boolean).join(" ");
    return /選手交代|投手交代|守備交代|代打|代走|ピッチャー交代|投手の交代|選手が交代|マウンドに上が|マウンドを降り/.test(text);
}

function formatPlay(play) {
    const inning = getValue(play, "Inning", "inning");
    const half = getValue(play, "TB", "tb");
    const halfText = half === "T" ? "表" : half === "B" ? "裏" : "";
    const text = getPlayText(play);
    return `${inning ? `${inning}回${halfText} ` : ""}${text || "詳細情報"}`;
}

function formatGameStats(data, type) {
    const rows = getArray(data, "data", "result", "players", "stats");
    if (!rows.length) return null;
    const selected = rows.slice(0, 12).map(player => {
        const name = getPlayerName(player);
        if (type === "batting") {
            const line = [
                `打数 ${getValue(player, "AtBat", "atBat", "AB") ?? "-"}`,
                `安打 ${getValue(player, "Hit", "Hits", "H") ?? "-"}`,
                `打点 ${getValue(player, "RBI", "rbi") ?? "-"}`,
                `本塁打 ${getValue(player, "HomeRun", "HR", "homeRun") ?? "-"}`
            ].join(" / ");
            return `・${name}：${line}`;
        }
        const line = [
            `投球回 ${getValue(player, "Inning", "IP", "inning") ?? "-"}`,
            `奪三振 ${getValue(player, "StrikeOut", "SO", "strikeOut") ?? "-"}`,
            `失点 ${getValue(player, "Run", "R", "run") ?? "-"}`
        ].join(" / ");
        return `・${name}：${line}`;
    });
    return selected.join("\n").slice(0, 1024);
}

function getRateLimit() {
    const now = Date.now();
    while (requestHistory.length && now - requestHistory[0] >= COOLDOWN_TIME) requestHistory.shift();
    if (requestHistory.length >= MAX_REQUESTS) {
        return { allowed: false, remaining: COOLDOWN_TIME - (now - requestHistory[0]) };
    }
    return { allowed: true };
}

function formatRemaining(ms) {
    const minutes = Math.ceil(ms / 60000);
    const hours = Math.floor(minutes / 60);
    return hours ? `${hours}時間${minutes % 60 ? `${minutes % 60}分` : ""}` : `${minutes}分`;
}

function addField(embed, name, value) {
    if (!value) return;
    embed.addFields({ name, value: String(value).slice(0, 1024) });
}

async function fetchOptional(endpoint, params) {
    try {
        return await apiFetch(endpoint, params);
    } catch (error) {
        console.warn(`${endpoint} の取得に失敗: ${error.message}`);
        return null;
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName("baseball")
        .setDescription("NPBの試合情報・選手成績・試合経過を表示します")
        .addStringOption(option =>
            option.setName("球団")
                .setDescription("球団を選択")
                .setRequired(true)
                .addChoices(...Object.keys(TEAMS).map(key => ({ name: TEAMS[key].name, value: key })))
        ),

    async execute(interaction) {
        const limit = getRateLimit();
        if (!limit.allowed) {
            return interaction.reply({
                content: `⏳ 1時間あたり最大${MAX_REQUESTS}回まで利用できます。\n次回アクセス可能まで：${formatRemaining(limit.remaining)}`,
                flags: MessageFlags.Ephemeral
            });
        }

        const key = interaction.options.getString("球団");
        const team = TEAMS[key];
        if (!team) {
            return interaction.reply({ content: "球団が見つかりません。", flags: MessageFlags.Ephemeral });
        }

        requestHistory.push(Date.now());
        await interaction.deferReply();

        try {
            const game = await getTodayGame(team.id);
            if (!game) {
                return interaction.editReply({
                    content: `⚾ ${team.name}\n${formatDateTime({})}\n本日の試合情報は見つかりませんでした。`
                });
            }

            const gameId = getGameId(game);
            if (!gameId) throw new Error("GameIDを取得できませんでした");

            const matchday = String(getValue(game, "GameDate", "gameDate", "game_date") ?? getToday());
            const [
                liveData,
                scoreData,
                lineupData,
                batterData,
                pbpData,
                overviewData,
                predictionData,
                gameBattingData,
                gamePitchingData
            ] = await Promise.all([
                fetchOptional("live_games", { GameID: gameId }),
                fetchOptional("current_score", { game_id: gameId }),
                fetchOptional("starting_members_for_flash", { gameId }),
                fetchOptional("batter_list", { team: team.id, year: SEASON }),
                fetchOptional("game_text_pbp", { GameID: gameId }),
                fetchOptional("game_over_view", { gameId }),
                fetchOptional("prediction_game", { GameID: gameId }),
                fetchOptional("both_batter_stats", { gameId, matchday }),
                fetchOptional("both_pitcher_game_stats", { gameId, matchday })
            ]);

            const live = unwrap(liveData);
            const score = unwrap(scoreData);
            const overview = unwrap(overviewData);
            const status = getStatus(game, live, score, overviewData ? overview : null);
            const inning = formatInning(liveData) ?? formatInning(scoreData);
            const stadium = getValue(game, "StadiumName", "stadiumName", "stadium_name", "球場名");
            const startTime = getValue(game, "StartTime", "startTime", "start_time", "GameTime");
            const attendance = getValue(overview, "Attendance", "attendance", "game_attendance");
            const duration = getValue(overview, "GameTime", "gameTime", "Duration", "duration", "game_duration");
            const winner = getValue(overview, "WinPitcher", "winningPitcher", "win_pitcher");
            const loser = getValue(overview, "LosePitcher", "losingPitcher", "loss_pitcher");
            const save = getValue(overview, "SavePitcher", "savePitcher", "save_pitcher");
            const result = getValue(overview, "Result", "result", "GameResult", "gameResult");
            const lineup = formatLineup(lineupData, team.id);
            const batters = getArray(batterData, "data", "result", "players");
            const plays = getPlayRows(pbpData);
            const substitutions = plays.filter(isSubstitution);
            const embed = new EmbedBuilder()
                .setTitle(`⚾ ${team.name}｜${status}`)
                .setColor(status === "試合終了" ? 0x808080 : status === "試合中" ? 0xe74c3c : 0x1e90ff)
                .setDescription(
                    `**${formatMatchup(game)}**\n` +
                    `${formatDateTime(game)}\n` +
                    `${stadium ? `球場：${stadium}\n` : ""}` +
                    `${startTime ? `開始予定：${startTime}\n` : ""}` +
                    `${status === "試合中" || status === "試合終了" ? `${formatScore(scoreData, game)}${inning ? `\n${inning}` : ""}` : "試合開始前"}`
                );

            if (status === "試合開始前") {
                const prediction = unwrap(predictionData);
                const homeStarter = getValue(prediction, "HomePitcherName", "homePitcherName", "home_pitcher", "H_PitcherName", "HomeStartingPitcher");
                const awayStarter = getValue(prediction, "VisitorPitcherName", "AwayPitcherName", "visitorPitcherName", "away_pitcher", "V_PitcherName", "VisitorStartingPitcher");
                addField(embed, "先発予想", `ビジター：${awayStarter ?? "未発表"}\nホーム：${homeStarter ?? "未発表"}`);
                addField(embed, "スタメン", formatLineupField(lineup, batters));
                addField(embed, "試合前情報", [
                    `試合日：${formatDateTime(game)}`,
                    `球場：${stadium ?? "未発表"}`,
                    `開始予定：${startTime ?? "未発表"}`,
                    `試合形式：${getValue(game, "GameKindName", "gameTypeName", "game_kind_name") ?? "公式戦"}`
                ].join("\n"));
            } else {
                addField(embed, "スタメン・今季成績", formatLineupField(lineup, batters));
            }

            if (status === "試合中") {
                const current = [
                    getValue(live, "TextInfo_Name", "gameStateName", "GameStateName"),
                    getValue(live, "TextInfo_Bat_Text", "currentPlay", "currentSituation"),
                    getValue(live, "batterName", "BatterName") ? `打者：${getValue(live, "batterName", "BatterName")}` : null,
                    getValue(live, "pitcherName", "PitcherName") ? `投手：${getValue(live, "pitcherName", "PitcherName")}` : null,
                    getValue(live, "ball", "Ball") !== null ? `B ${getValue(live, "ball", "Ball")}` : null,
                    getValue(live, "strike", "Strike") !== null ? `S ${getValue(live, "strike", "Strike")}` : null,
                    getValue(live, "out", "Out") !== null ? `O ${getValue(live, "out", "Out")}` : null
                ].filter(Boolean).join("\n");
                addField(embed, "現在の状況", current);
            }

            if (substitutions.length) {
                const text = substitutions.slice(-12).map(formatPlay).join("\n");
                addField(embed, "🔄 選手交代・途中出場", text);
            } else if (status === "試合中" && plays.length) {
                addField(embed, "🔄 選手交代・途中出場", "現在、取得できる交代情報はありません。");
            }

            if (status === "試合中" || status === "試合終了") {
                const recent = plays.slice(-10).map(formatPlay).filter(Boolean);
                addField(embed, "試合経過（直近10件）", recent.join("\n"));
            }

            if (status === "試合終了") {
                addField(embed, "試合結果・投手", [
                    result ? `結果：${result}` : null,
                    winner ? `勝利投手：${winner}` : null,
                    loser ? `敗戦投手：${loser}` : null,
                    save ? `セーブ：${save}` : null,
                    attendance !== null ? `観客数：${Number(attendance).toLocaleString("ja-JP")}人` : null,
                    duration ? `試合時間：${duration}` : null
                ].filter(Boolean).join("\n"));
                addField(embed, "打撃成績（試合）", formatGameStats(gameBattingData, "batting"));
                addField(embed, "投手成績（試合）", formatGameStats(gamePitchingData, "pitching"));
            }

            embed.setFooter({ text: `データ：SPAIA NPB API ｜ 1時間${MAX_REQUESTS}回まで` });
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error("野球コマンドエラー:", error);
            await interaction.editReply({
                content: "野球データの取得に失敗しました。時間をおいて再実行してください。"
            });
        }
    }
};
