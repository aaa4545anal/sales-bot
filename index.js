import express from 'express';
import { readFile, readdir } from 'node:fs/promises';
import {
  Client,
  GatewayIntentBits,
  Events,
  EmbedBuilder,
  AttachmentBuilder,
  SlashCommandBuilder,
  MessageFlags,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionFlagsBits,
} from 'discord.js';

const TOKEN = process.env.TOKEN;

const app = express();
app.get('/', (_req, res) => res.send('alive'));
app.listen(process.env.PORT || 3000);

// ==========================================
// 1. 実績用データ（既存ラインナップ）
// ==========================================
const PRODUCTS = [
  {
    name: '石垢バウンティ',
    reviews: [
      'ダイヤが大量に入ってて引き継ぎも一瞬でした！神引きできて最高です。',
      '超フェス狙いで購入しました。対応が早くて安心して取引できました！',
      '初めての購入でしたが丁寧に案内してもらえてスムーズにログインできました。',
      'コスパ最強です。またサブ垢が欲しくなったらリピートします！',
    ],
  },
  {
    name: 'Fortnite課金代行',
    reviews: [
      '正規よりかなり安くV-Bucksをチャージできて大満足です！',
      'BANなどの心配もなく、すぐ反映されて欲しいスキンが買えました！',
      '作業がめちゃくちゃ早くて助かりました。またお願いします！',
      '友達にもおすすめしました。対応が丁寧で信頼できます。',
    ],
  },
  {
    name: 'Netflix',
    reviews: [
      '4K画質で問題なく視聴できています！手続きもすぐ終わりました。',
      '毎月のサブスク代がかなり浮いて助かってます。動作も安定してます！',
      'すぐにアカウント情報が届いてその日のうちに映画が見れました！',
      '対応がスピーディーで安心感があります。また更新時期にお願いします。',
    ],
  },
  {
    name: 'Amazonプライム・ビデオ',
    reviews: [
      'ちゃんと使えてよかった！',
      'アニメも映画も問題なく見れてます。安くて本当にありがたいです！',
      '購入してから使えるようになるまでがとても早かったです！',
      'スマホでもテレビでも問題なく視聴できて大満足です。',
    ],
  },
  {
    name: 'Spotify premium',
    reviews: [
      '広告なしでオフライン再生もバッチリ使えてます！最高です。',
      'ずっと通常プランだったので快適すぎて感動しました。対応も早いです！',
      '問題なくプレミアム化できました！お気に入りの曲が聴き放題で嬉しい。',
      '安くてすぐ使えるようになるのでコスパ抜群です。また利用します！',
    ],
  },
  {
    name: 'ゲーム垢買取',
    reviews: [
      '思ったより高く売れてよかった！',
      '査定から入金までがとにかく早くて助かりました！対応も丁寧です。',
      '他よりも高い金額で買い取ってもらえて大満足です！',
      '初めてのアカウント売却で不安でしたが、分かりやすく案内してくれました。',
    ],
  },
];

const pick = a => a[Math.floor(Math.random() * a.length)];

let FILES = [];
try {
  FILES = (await readdir('./images'))
    .filter(f => /\.(png|jpe?g|webp)$/i.test(f))
    .sort();
} catch {
  console.log('images フォルダが無い（画像なしで動作します）');
}

// ==========================================
// 2. 永続データベース（Discord専用チャンネル保存方式）
// ==========================================
// guildId => { config: { staffRoleId, logChannelId, buyerRoleId, verifyRoleId, dbChannelId }, vending: { [itemId]: { id, name, price, desc, stocks: [] } }, vendingPanels: [{ channelId, messageId }] }
const store = new Map();

function getGuildData(guildId) {
  if (!store.has(guildId)) {
    store.set(guildId, {
      config: {
        staffRoleId: null,
        logChannelId: null,
        buyerRoleId: null,
        verifyRoleId: null,
        dbChannelId: null,
      },
      vending: {},
      vendingPanels: [],
    });
  }
  return store.get(guildId);
}

async function saveGuildData(guild) {
  const data = getGuildData(guild.id);
  let dbChannel = data.config.dbChannelId
    ? guild.channels.cache.get(data.config.dbChannelId)
    : guild.channels.cache.find(c => c.name === 'bot-database' && c.type === ChannelType.GuildText);

  if (!dbChannel) {
    try {
      dbChannel = await guild.channels.create({
        name: 'bot-database',
        type: ChannelType.GuildText,
        topic: '※Botの在庫・設定自動保存用チャンネル（削除しないでください）',
        permissionOverwrites: [
          { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
          { id: guild.client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        ],
      });
      data.config.dbChannelId = dbChannel.id;
    } catch (e) {
      console.error('DBチャンネル作成失敗:', e);
      return;
    }
  }

  const jsonStr = JSON.stringify(data);
  const buf = Buffer.from(jsonStr, 'utf-8');
  const file = new AttachmentBuilder(buf, { name: 'db.json' });

  try {
    const msgs = await dbChannel.messages.fetch({ limit: 5 });
    const botMsg = msgs.find(m => m.author.id === guild.client.user.id && m.attachments.size > 0);
    if (botMsg) {
      await botMsg.edit({ content: `最終更新: <t:${Math.floor(Date.now() / 1000)}:R>`, files: [file] });
    } else {
      await dbChannel.send({ content: `最終更新: <t:${Math.floor(Date.now() / 1000)}:R>`, files: [file] });
    }
  } catch (e) {
    console.error('DB保存エラー:', e);
  }
}

async function loadAllGuildData(client) {
  for (const guild of client.guilds.cache.values()) {
    const dbChannel = guild.channels.cache.find(c => c.name === 'bot-database' && c.type === ChannelType.GuildText);
    if (!dbChannel) continue;
    try {
      const msgs = await dbChannel.messages.fetch({ limit: 5 });
      const botMsg = msgs.find(m => m.author.id === client.user.id && m.attachments.size > 0);
      if (botMsg) {
        const url = botMsg.attachments.first().url;
        const res = await fetch(url);
        const parsed = await res.json();
        parsed.config.dbChannelId = dbChannel.id;
        store.set(guild.id, parsed);
        console.log(`[DB復元] ${guild.name} のデータを読み込みました`);
      }
    } catch (e) {
      console.error(`[DB復元失敗] ${guild.name}:`, e);
    }
  }
}

// ==========================================
// 3. 実績送信ロジック
// ==========================================
let recentProducts = [];
let recentBuyers = [];

function pickWithoutRecent(list, recentList, getKey) {
  const filtered = list.filter(item => !recentList.includes(getKey(item)));
  const pool = filtered.length > 0 ? filtered : list;
  return pick(pool);
}

async function sendAchievement(channel, fallbackUser, custom = null) {
  let productName, reviewText, rating, buyerId;

  if (custom) {
    productName = custom.productName;
    reviewText = custom.reviewText;
    rating = custom.rating;
    buyerId = custom.buyerId;
  } else {
    const p = pickWithoutRecent(PRODUCTS, recentProducts, item => item.name);
    recentProducts = [p.name, ...recentProducts].slice(0, 2);
    productName = p.name;
    reviewText = pick(p.reviews);
    rating = pick([5, 5, 5, 4, 4]);

    let buyer = fallbackUser;
    try {
      const members = await channel.guild.members.fetch();
      const pool = [...members.values()].filter(m => !m.user.bot);
      if (pool.length) buyer = pickWithoutRecent(pool, recentBuyers, m => m.id);
    } catch {}
    buyerId = buyer.id;
    recentBuyers = [buyerId, ...recentBuyers].slice(0, 2);
  }

  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const time = new Date().toLocaleTimeString('ja-JP', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    minute: '2-digit',
  });

  const embed = new EmbedBuilder()
    .setColor(0xF1C40F)
    .setTitle('💰 販売実績')
    .addFields(
      { name: 'サーバー', value: channel.guild.name, inline: false },
      { name: '購入者', value: `<@${buyerId}>`, inline: false },
      { name: '商品', value: productName, inline: false },
      { name: 'レビュー', value: `${stars}\n${reviewText}`, inline: false },
    )
    .setFooter({ text: `全サーバーの販売実績 | 今日 ${time}` });

  const payload = { embeds: [embed] };
  if (FILES.length > 0) {
    const imgName = pick(FILES);
    embed.setThumbnail(`attachment://${imgName}`);
    const file = new AttachmentBuilder(await readFile(`./images/${imgName}`), { name: imgName });
    payload.files = [file];
  }
  await channel.send(payload);
}

function generateActiveDelays(count) {
  const now = Date.now();
  const validDelays = [];
  let attempts = 0;
  while (validDelays.length < count && attempts < 5000) {
    attempts++;
    const delay = Math.floor(Math.random() * 24 * 60 * 60 * 1000);
    const targetDate = new Date(now + delay);
    const jstHour = Number(
      targetDate.toLocaleString('en-US', {
        timeZone: 'Asia/Tokyo',
        hour: 'numeric',
        hour12: false,
      })
    );
    if (jstHour >= 9 || jstHour === 0) validDelays.push(delay);
  }
  return validDelays.sort((a, b) => a - b);
}

let scheduledTimers = [];
function clearAllTimers() {
  for (const t of scheduledTimers) clearTimeout(t);
  scheduledTimers = [];
}

// ==========================================
// 4. 自販機パネル生成＆全パネル自動更新
// ==========================================
function buildVendingPayload(guild) {
  const data = getGuildData(guild.id);
  const items = Object.values(data.vending);

  const embed = new EmbedBuilder()
    .setColor(0x2ECC71)
    .setTitle('🏪 自動販売機（24時間即時対応）')
    .setDescription(
      items.length === 0
        ? '現在販売中の商品はありません。'
        : '下のメニューから購入したい商品を選んでください。\nお支払い確認後、**DMへ自動納品**されます！'
    )
    .setFooter({ text: `${guild.name} | 在庫はリアルタイム更新されます` });

  if (items.length > 0) {
    for (const item of items) {
      const stockCount = item.stocks.length;
      const statusText = stockCount > 0 ? `🟢 在庫: **${stockCount}個**` : '🔴 **売り切れ**';
      embed.addFields({
        name: `${item.name} — ¥${item.price.toLocaleString('ja-JP')}`,
        value: `${item.desc || '即時納品対応商品'}\n${statusText}`,
        inline: false,
      });
    }
  }

  const availableItems = items.filter(i => i.stocks.length > 0);
  if (availableItems.length === 0) {
    return { embeds: [embed], components: [] };
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId('vending_select')
    .setPlaceholder('🛒 購入する商品を選択してください')
    .addOptions(
      availableItems.slice(0, 25).map(item => ({
        label: `${item.name}（¥${item.price.toLocaleString('ja-JP')}）`,
        description: `残り在庫: ${item.stocks.length}個 | ${item.desc?.slice(0, 40) || '即時納品'}`,
        value: item.id,
      }))
    );

  return {
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(select)],
  };
}

async function refreshAllVendingPanels(guild) {
  const data = getGuildData(guild.id);
  const payload = buildVendingPayload(guild);
  const validPanels = [];

  for (const p of data.vendingPanels) {
    try {
      const ch = await guild.channels.fetch(p.channelId);
      const msg = await ch.messages.fetch(p.messageId);
      await msg.edit(payload);
      validPanels.push(p);
    } catch {}
  }
  data.vendingPanels = validPanels;
}

// ==========================================
// 5. Bot本体＆スラッシュコマンド定義
// ==========================================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once(Events.ClientReady, async c => {
  console.log(`ログイン: ${c.user.tag}`);
  await loadAllGuildData(c);

  const commands = [
    // --- 実績系 ---
    new SlashCommandBuilder()
      .setName('実績')
      .setDescription('販売実績を今すぐ1回ランダムに表示します'),
    new SlashCommandBuilder()
      .setName('実績自動')
      .setDescription('24時間以内（深夜1時〜朝9時を除く）にランダムで48回自動送信します'),
    new SlashCommandBuilder()
      .setName('実績停止')
      .setDescription('予約中の自動送信をすべて停止します'),
    new SlashCommandBuilder()
      .setName('実績指定')
      .setDescription('商品・購入者・レビューを指定して実績を投稿します')
      .addStringOption(o => o.setName('商品').setDescription('商品名').setRequired(true).addChoices(...PRODUCTS.map(p => ({ name: p.name, value: p.name }))))
      .addUserOption(o => o.setName('購入者').setDescription('購入者').setRequired(true))
      .addStringOption(o => o.setName('レビュー').setDescription('レビュー内容').setRequired(true))
      .addIntegerOption(o => o.setName('星').setDescription('評価1〜5').setMinValue(1).setMaxValue(5).setRequired(false)),

    // --- 初期設定 ---
    new SlashCommandBuilder()
      .setName('初期設定')
      .setDescription('スタッフロール・ログ保存先・購入者ロールなどを設定します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addRoleOption(o => o.setName('スタッフロール').setDescription('チケット対応を行う運営ロール').setRequired(false))
      .addChannelOption(o => o.setName('ログチャンネル').setDescription('チケット履歴や購入通知を送るチャンネル').addChannelTypes(ChannelType.GuildText).setRequired(false))
      .addRoleOption(o => o.setName('購入者ロール').setDescription('購入完了時に自動付与するロール').setRequired(false))
      .addRoleOption(o => o.setName('認証ロール').setDescription('認証パネルで付与するロール').setRequired(false)),

    // --- チケット系 ---
    new SlashCommandBuilder()
      .setName('チケットパネル')
      .setDescription('お問い合わせ・購入チケット作成パネルを設置します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o => o.setName('タイトル').setDescription('パネルのタイトル（省略可）').setRequired(false))
      .addStringOption(o => o.setName('説明').setDescription('パネルの説明文（省略可）').setRequired(false)),

    // --- 自販機系 ---
    new SlashCommandBuilder()
      .setName('自販機商品追加')
      .setDescription('自販機に商品を登録・在庫を追加します（モーダルが開きます）')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder()
      .setName('自販機設置')
      .setDescription('このチャンネルに自動販売機パネルを設置します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder()
      .setName('自販機在庫確認')
      .setDescription('登録中の自販機商品と在庫一覧を確認・削除します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o => o.setName('削除する商品id').setDescription('商品を丸ごと削除したい場合のみ商品IDを入力').setRequired(false)),

    // --- 認証・お知らせ ---
    new SlashCommandBuilder()
      .setName('認証パネル')
      .setDescription('ワンクリック認証パネルを設置します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder()
      .setName('お知らせ')
      .setDescription('きれいな埋め込みメッセージ（ルール・料金表など）を作成します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  ];

  try {
    await c.application.commands.set(commands);
    console.log('全11個のスラッシュコマンドを登録しました');
  } catch (err) {
    console.error('コマンド登録エラー:', err);
  }
});

// ==========================================
// 6. インタラクション処理（コマンド・ボタン・セレクト・モーダル）
// ==========================================
client.on(Events.InteractionCreate, async interaction => {
  const guild = interaction.guild;
  if (!guild) return;
  const data = getGuildData(guild.id);

  // ------------------------------------------
  // A. スラッシュコマンド
  // ------------------------------------------
  if (interaction.isChatInputCommand()) {
    const cmd = interaction.commandName;

    // 1. /実績
    if (cmd === '実績') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await sendAchievement(interaction.channel, interaction.user);
      await interaction.deleteReply();
      return;
    }

    // 2. /実績自動
    if (cmd === '実績自動') {
      clearAllTimers();
      const delays = generateActiveDelays(48);
      for (const delay of delays) {
        const timer = setTimeout(async () => {
          try {
            await sendAchievement(interaction.channel, interaction.user);
          } catch (e) {
            console.error(e);
          } finally {
            scheduledTimers = scheduledTimers.filter(t => t !== timer);
          }
        }, delay);
        scheduledTimers.push(timer);
      }
      const firstMin = Math.round(delays[0] / 60000);
      await interaction.reply({
        content: `✅ **24時間以内（深夜1時〜朝9時を除く）にランダムで${delays.length}回** の自動送信を開始しました！（1回目は約${firstMin}分後）`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // 3. /実績停止
    if (cmd === '実績停止') {
      const remaining = scheduledTimers.length;
      clearAllTimers();
      await interaction.reply({
        content: remaining > 0 ? `🛑 残り **${remaining}回** の自動送信を停止しました。` : '予約中の自動送信はありません。',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // 4. /実績指定
    if (cmd === '実績指定') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await sendAchievement(interaction.channel, interaction.user, {
        productName: interaction.options.getString('商品'),
        buyerId: interaction.options.getUser('購入者').id,
        reviewText: interaction.options.getString('レビュー'),
        rating: interaction.options.getInteger('星') ?? 5,
      });
      await interaction.deleteReply();
      return;
    }

    // 5. /初期設定
    if (cmd === '初期設定') {
      const staff = interaction.options.getRole('スタッフロール');
      const logCh = interaction.options.getChannel('ログチャンネル');
      const buyer = interaction.options.getRole('購入者ロール');
      const verify = interaction.options.getRole('認証ロール');

      if (staff) data.config.staffRoleId = staff.id;
      if (logCh) data.config.logChannelId = logCh.id;
      if (buyer) data.config.buyerRoleId = buyer.id;
      if (verify) data.config.verifyRoleId = verify.id;

      await saveGuildData(guild);

      const embed = new EmbedBuilder()
        .setColor(0x3498DB)
        .setTitle('⚙️ サーバー設定を保存しました')
        .addFields(
          { name: 'スタッフロール', value: data.config.staffRoleId ? `<@&${data.config.staffRoleId}>` : '未設定', inline: true },
          { name: 'ログチャンネル', value: data.config.logChannelId ? `<#${data.config.logChannelId}>` : '未設定', inline: true },
          { name: '購入者ロール', value: data.config.buyerRoleId ? `<@&${data.config.buyerRoleId}>` : '未設定', inline: true },
          { name: '認証ロール', value: data.config.verifyRoleId ? `<@&${data.config.verifyRoleId}>` : '未設定', inline: true },
        );
      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      return;
    }

    // 6. /チケットパネル
    if (cmd === 'チケットパネル') {
      const title = interaction.options.getString('タイトル') || '🎫 お問い合わせ・購入窓口';
      const desc = interaction.options.getString('説明') || 'ご希望の用件を下のメニューから選択してください。\nあなたとスタッフだけの専用チャンネルが作成されます。';

      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle(title)
        .setDescription(desc)
        .setFooter({ text: `${guild.name} サポート窓口` });

      const select = new StringSelectMenuBuilder()
        .setCustomId('ticket_create_select')
        .setPlaceholder('📩 用件を選択してチケットを作成')
        .addOptions(
          { label: '🛒 商品を購入したい', description: '代行・アカウント等の購入依頼はこちら', value: 'buy' },
          { label: '💰 アカウントを売りたい（買取査定）', description: 'ゲーム垢の買取査定・売却相談はこちら', value: 'sell' },
          { label: '❓ 質問・その他のお問い合わせ', description: '在庫確認や不明点の相談はこちら', value: 'ask' },
        );

      await interaction.channel.send({
        embeds: [embed],
        components: [new ActionRowBuilder().addComponents(select)],
      });
      await interaction.reply({ content: '✅ チケットパネルを設置しました！', flags: MessageFlags.Ephemeral });
      return;
    }

    // 7. /自販機商品追加（モーダル表示）
    if (cmd === '自販機商品追加') {
      const modal = new ModalBuilder()
        .setCustomId('vending_add_modal')
        .setTitle('🏪 自販機商品の登録・在庫補充');

      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('item_name')
            .setLabel('商品名（既存と同じ名前なら在庫が追加されます）')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('例: Netflix 4K 1ヶ月保証')
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('item_price')
            .setLabel('価格（半角数字のみ）')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('例: 500')
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('item_desc')
            .setLabel('商品の説明文')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('例: 購入後DMにログイン情報が自動送信されます')
            .setRequired(false)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('item_stocks')
            .setLabel('納品データ（1行につき1在庫として登録されます）')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('例:\nmail1@example.com : pass1234\nmail2@example.com : pass5678')
            .setRequired(true)
        )
      );

      await interaction.showModal(modal);
      return;
    }

    // 8. /自販機設置
    if (cmd === '自販機設置') {
      const payload = buildVendingPayload(guild);
      const msg = await interaction.channel.send(payload);
      data.vendingPanels.push({ channelId: interaction.channel.id, messageId: msg.id });
      await saveGuildData(guild);
      await interaction.reply({ content: '✅ 自動販売機パネルを設置しました！', flags: MessageFlags.Ephemeral });
      return;
    }

    // 9. /自販機在庫確認
    if (cmd === '自販機在庫確認') {
      const deleteId = interaction.options.getString('削除する商品id');
      if (deleteId && data.vending[deleteId]) {
        const deletedName = data.vending[deleteId].name;
        delete data.vending[deleteId];
        await saveGuildData(guild);
        await refreshAllVendingPanels(guild);
        await interaction.reply({ content: `🗑️ 商品「**${deletedName}**」を削除しました。`, flags: MessageFlags.Ephemeral });
        return;
      }

      const items = Object.values(data.vending);
      if (items.length === 0) {
        await interaction.reply({ content: '現在登録されている自販機商品はありません。`/自販機商品追加` から登録できます。', flags: MessageFlags.Ephemeral });
        return;
      }

      const lines = items.map(
        i => `• **${i.name}**（ID: \`${i.id}\`）| ¥${i.price} | 残り在庫: **${i.stocks.length}個**`
      );
      await interaction.reply({
        content: `📦 **現在の自販機在庫一覧**\n${lines.join('\n')}\n\n※商品を消す場合は \`/自販機在庫確認 削除する商品id:ID\` を実行してください。`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // 10. /認証パネル
    if (cmd === '認証パネル') {
      const embed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle('✅ サーバー認証')
        .setDescription('ルールを確認のうえ、下のボタンを押して認証を完了してください。');

      const btn = new ButtonBuilder()
        .setCustomId('verify_user_btn')
        .setLabel('認証する')
        .setStyle(ButtonStyle.Success)
        .setEmoji('✅');

      await interaction.channel.send({
        embeds: [embed],
        components: [new ActionRowBuilder().addComponents(btn)],
      });
      await interaction.reply({ content: '✅ 認証パネルを設置しました！', flags: MessageFlags.Ephemeral });
      return;
    }

    // 11. /お知らせ（モーダル表示）
    if (cmd === 'お知らせ') {
      const modal = new ModalBuilder()
        .setCustomId('announce_modal')
        .setTitle('📢 埋め込みお知らせ作成');

      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('ann_title')
            .setLabel('タイトル')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('例: 💳 お支払い方法・ご利用規約')
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('ann_body')
            .setLabel('本文（改行やMarkdownが使えます）')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('例:\n・PayPay送金\n・各種ギフトコード\n※入金後のキャンセルは不可となります。')
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('ann_color')
            .setLabel('枠の色（16進数カラーコード / 省略でゴールド）')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('例: F1C40F や 3498DB や 2ECC71')
            .setRequired(false)
        )
      );

      await interaction.showModal(modal);
      return;
    }
  }

  // ------------------------------------------
  // B. セレクトメニュー操作
  // ------------------------------------------
  if (interaction.isStringSelectMenu()) {
    // チケット用件選択 -> 事前ヒアリングモーダルを開く
    if (interaction.customId === 'ticket_create_select') {
      const categoryType = interaction.values[0];
      const labels = {
        buy: ['🛒 商品購入チケット', '希望する商品名・個数', '希望する支払い方法（PayPayなど）'],
        sell: ['💰 買取査定チケット', '売却したいゲーム名・アカウント内容', '希望買取金額・支払い受取方法'],
        ask: ['❓ お問い合わせチケット', 'お問い合わせの件名', '詳しい質問内容'],
      };
      const [title, q1, q2] = labels[categoryType] || labels.ask;

      const modal = new ModalBuilder()
        .setCustomId(`ticket_modal_${categoryType}`)
        .setTitle(title);

      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('ticket_q1')
            .setLabel(q1)
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('ticket_q2')
            .setLabel(q2)
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
        )
      );

      await interaction.showModal(modal);
      return;
    }

    // 自販機商品選択 -> 専用購入チケット（決済＆自動納品チャンネル）を作成
    if (interaction.customId === 'vending_select') {
      const itemId = interaction.values[0];
      const item = data.vending[itemId];
      if (!item || item.stocks.length === 0) {
        await interaction.reply({ content: '❌ 申し訳ありません、この商品はたった今売り切れました。', flags: MessageFlags.Ephemeral });
        await refreshAllVendingPanels(guild);
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const overwrites = [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
      ];
      if (data.config.staffRoleId) {
        overwrites.push({
          id: data.config.staffRoleId,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
        });
      }

      const ch = await guild.channels.create({
        name: `購入-${interaction.user.username}`.slice(0, 30),
        type: ChannelType.GuildText,
        topic: `vending:${itemId}:${interaction.user.id}`,
        permissionOverwrites: overwrites,
      });

      const embed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle('🛒 自動販売機 — お支払い手続き')
        .setDescription(
          `<@${interaction.user.id}> さん、ご購入ありがとうございます！\n` +
          `運営スタッフがお支払いを確認次第、下のボタンを押すと**DMへ商品が自動納品**されます。`
        )
        .addFields(
          { name: '購入商品', value: item.name, inline: true },
          { name: 'お支払い金額', value: `**¥${item.price.toLocaleString('ja-JP')}**`, inline: true },
          { name: '現在在庫', value: `${item.stocks.length}個`, inline: true },
        );

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`vending_approve_${itemId}_${interaction.user.id}`)
          .setLabel('✅ 支払い確認・自動納品（スタッフ用）')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('ticket_close_btn')
          .setLabel('🔒 キャンセル・閉じる')
          .setStyle(ButtonStyle.Danger)
      );

      const staffPing = data.config.staffRoleId ? `<@&${data.config.staffRoleId}>` : '';
      await ch.send({ content: `${staffPing} <@${interaction.user.id}>`, embeds: [embed], components: [row] });
      await interaction.editReply({ content: `✅ 専用購入チャンネルを作成しました → <#${ch.id}>` });
      return;
    }
  }

  // ------------------------------------------
  // C. モーダル送信処理
  // ------------------------------------------
  if (interaction.isModalSubmit()) {
    // 1. チケット作成モーダル完了 -> チャンネル生成
    if (interaction.customId.startsWith('ticket_modal_')) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const type = interaction.customId.replace('ticket_modal_', '');
      const q1 = interaction.fields.getTextInputValue('ticket_q1');
      const q2 = interaction.fields.getTextInputValue('ticket_q2');

      const typeNames = { buy: '購入', sell: '買取', ask: '質問' };
      const prefix = typeNames[type] || '相談';

      const overwrites = [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
        { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
      ];
      if (data.config.staffRoleId) {
        overwrites.push({
          id: data.config.staffRoleId,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
        });
      }

      const ch = await guild.channels.create({
        name: `${prefix}-${interaction.user.username}`.slice(0, 30),
        type: ChannelType.GuildText,
        permissionOverwrites: overwrites,
      });

      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle(`🎫 ${prefix}チケット — ${interaction.user.tag}`)
        .addFields(
          { name: '📋 内容・希望商品', value: q1, inline: false },
          { name: '💬 詳細・支払い方法', value: q2, inline: false },
        )
        .setFooter({ text: '対応が完了したら下のボタンからチケットを閉じてください' });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ticket_complete_role_${interaction.user.id}`)
          .setLabel('👑 購入者ロール付与（スタッフ用）')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('ticket_close_btn')
          .setLabel('🔒 チケットを閉じる（ログ保存）')
          .setStyle(ButtonStyle.Danger)
      );

      const staffPing = data.config.staffRoleId ? `<@&${data.config.staffRoleId}>` : '';
      await ch.send({ content: `${staffPing} <@${interaction.user.id}>`, embeds: [embed], components: [row] });
      await interaction.editReply({ content: `✅ チケットを作成しました → <#${ch.id}>` });
      return;
    }

    // 2. 自販機商品追加モーダル
    if (interaction.customId === 'vending_add_modal') {
      const name = interaction.fields.getTextInputValue('item_name').trim();
      const price = Math.max(0, parseInt(interaction.fields.getTextInputValue('item_price').replace(/[^0-9]/g, ''), 10) || 0);
      const desc = interaction.fields.getTextInputValue('item_desc').trim();
      const rawStocks = interaction.fields.getTextInputValue('item_stocks');
      const newStocks = rawStocks.split(/\r?\n/).map(s => s.trim()).filter(Boolean);

      // 同名商品があれば在庫追加、なければ新規ID作成
      let existing = Object.values(data.vending).find(i => i.name === name);
      if (existing) {
        existing.price = price;
        if (desc) existing.desc = desc;
        existing.stocks.push(...newStocks);
      } else {
        const id = `item_${Date.now().toString(36)}`;
        data.vending[id] = { id, name, price, desc, stocks: newStocks };
        existing = data.vending[id];
      }

      await saveGuildData(guild);
      await refreshAllVendingPanels(guild);

      await interaction.reply({
        content: `✅ **${existing.name}** に在庫を **${newStocks.length}個** 追加しました！（合計在庫: **${existing.stocks.length}個** / 価格: ¥${existing.price}）`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // 3. お知らせ作成モーダル
    if (interaction.customId === 'announce_modal') {
      const title = interaction.fields.getTextInputValue('ann_title');
      const body = interaction.fields.getTextInputValue('ann_body');
      const colorHex = (interaction.fields.getTextInputValue('ann_color') || 'F1C40F').replace('#', '').trim();
      const colorNum = parseInt(colorHex, 16) || 0xF1C40F;

      const embed = new EmbedBuilder()
        .setColor(colorNum)
        .setTitle(title)
        .setDescription(body)
        .setFooter({ text: guild.name });

      await interaction.channel.send({ embeds: [embed] });
      await interaction.reply({ content: '✅ お知らせを投稿しました！', flags: MessageFlags.Ephemeral });
      return;
    }
  }

  // ------------------------------------------
  // D. ボタン操作
  // ------------------------------------------
  if (interaction.isButton()) {
    // 1. 認証ボタン
    if (interaction.customId === 'verify_user_btn') {
      if (!data.config.verifyRoleId) {
        await interaction.reply({ content: '⚠️ 管理者がまだ `/初期設定` で認証ロールを設定していません。', flags: MessageFlags.Ephemeral });
        return;
      }
      try {
        await interaction.member.roles.add(data.config.verifyRoleId);
        await interaction.reply({ content: '✅ 認証が完了しました！チャンネルが解放されました。', flags: MessageFlags.Ephemeral });
      } catch {
        await interaction.reply({ content: '❌ ロール付与に失敗しました（Botのロール位置を認証ロールより上に配置してください）。', flags: MessageFlags.Ephemeral });
      }
      return;
    }

    // 2. チケット内で購入者ロール付与
    if (interaction.customId.startsWith('ticket_complete_role_')) {
      const isStaff = interaction.member.permissions.has(PermissionFlagsBits.Administrator) ||
        (data.config.staffRoleId && interaction.member.roles.cache.has(data.config.staffRoleId));
      if (!isStaff) {
        await interaction.reply({ content: '❌ このボタンはスタッフのみ使用できます。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (!data.config.buyerRoleId) {
        await interaction.reply({ content: '⚠️ `/初期設定` で購入者ロールを設定してください。', flags: MessageFlags.Ephemeral });
        return;
      }
      const targetUserId = interaction.customId.replace('ticket_complete_role_', '');
      try {
        const targetMember = await guild.members.fetch(targetUserId);
        await targetMember.roles.add(data.config.buyerRoleId);
        await interaction.reply({ content: `👑 <@${targetUserId}> さんに <@&${data.config.buyerRoleId}> を付与しました！` });
      } catch {
        await interaction.reply({ content: '❌ ロール付与に失敗しました（Botのロール順位を確認してください）。', flags: MessageFlags.Ephemeral });
      }
      return;
    }

    // 3. 自販機：支払い確認＆DM自動納品
    if (interaction.customId.startsWith('vending_approve_')) {
      const isStaff = interaction.member.permissions.has(PermissionFlagsBits.Administrator) ||
        (data.config.staffRoleId && interaction.member.roles.cache.has(data.config.staffRoleId));
      if (!isStaff) {
        await interaction.reply({ content: '❌ このボタンはスタッフのみ使用できます。', flags: MessageFlags.Ephemeral });
        return;
      }

      const [, , itemId, buyerId] = interaction.customId.split('_');
      const item = data.vending[itemId];
      if (!item || item.stocks.length === 0) {
        await interaction.reply({ content: '❌ この商品の在庫が0個のため納品できません。', flags: MessageFlags.Ephemeral });
        return;
      }

      await interaction.deferReply();

      // 在庫を先頭から1つ取り出す
      const deliveredContent = item.stocks.shift();
      await saveGuildData(guild);
      await refreshAllVendingPanels(guild);

      // 購入者のDMへ送信
      let dmSuccess = true;
      try {
        const buyerUser = await client.users.fetch(buyerId);
        const dmEmbed = new EmbedBuilder()
          .setColor(0x2ECC71)
          .setTitle('🎉 ご購入ありがとうございます！（自動納品）')
          .addFields(
            { name: 'サーバー', value: guild.name, inline: true },
            { name: '商品名', value: item.name, inline: true },
            { name: '📦 納品データ', value: `\`\`\`\n${deliveredContent}\n\`\`\``, inline: false },
          )
          .setFooter({ text: '大切に保管してください' });
        await buyerUser.send({ embeds: [dmEmbed] });
      } catch {
        dmSuccess = false;
      }

      // 購入者ロール自動付与
      if (data.config.buyerRoleId) {
        try {
          const m = await guild.members.fetch(buyerId);
          await m.roles.add(data.config.buyerRoleId);
        } catch {}
      }

      // ログチャンネルへ記録
      if (data.config.logChannelId) {
        try {
          const logCh = await guild.channels.fetch(data.config.logChannelId);
          await logCh.send({
            content: `🧾 **自販機売上ログ** | 購入者: <@${buyerId}> | 商品: **${item.name}**（¥${item.price}）| 残り在庫: ${item.stocks.length}個`,
          });
        } catch {}
      }

      if (dmSuccess) {
        await interaction.editReply({
          content: `✅ <@${buyerId}> さんのDMへ **${item.name}** を自動納品しました！（残り在庫: ${item.stocks.length}個）\n内容を確認したら「🔒 閉じる」でチャンネルを削除できます。`,
        });
      } else {
        await interaction.editReply({
          content: `⚠️ <@${buyerId}> さんがDMを拒否しているためDM送信できませんでした。\n（取り出した在庫データ: ||${deliveredContent}|| ）`,
        });
      }
      return;
    }

    // 4. チケットを閉じる（会話ログをテキスト保存してから削除）
    if (interaction.customId === 'ticket_close_btn') {
      await interaction.reply('🔒 5秒後にチケットを閉じて履歴ログを保存します...');

      // ログチャンネルが設定されていれば会話履歴をtxtで保存
      if (data.config.logChannelId) {
        try {
          const logCh = await guild.channels.fetch(data.config.logChannelId);
          const fetched = await interaction.channel.messages.fetch({ limit: 100 });
          const sorted = [...fetched.values()].reverse();
          const logText = sorted
            .map(m => `[${new Date(m.createdTimestamp).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })}] ${m.author.tag}: ${m.content || '(埋め込み/添付)'}`)
            .join('\n');

          const file = new AttachmentBuilder(Buffer.from(logText || '履歴なし', 'utf-8'), {
            name: `log-${interaction.channel.name}.txt`,
          });
          await logCh.send({
            content: `📁 チケット履歴保存: **#${interaction.channel.name}**（クローズ実行: <@${interaction.user.id}>）`,
            files: [file],
          });
        } catch (e) {
          console.error('ログ保存失敗:', e);
        }
      }

      setTimeout(async () => {
        try {
          await interaction.channel.delete();
        } catch {}
      }, 5000);
    }
  }
});

client.login(TOKEN);
