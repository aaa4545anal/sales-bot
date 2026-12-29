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
  LabelBuilder,
  FileUploadBuilder,
  ChannelType,
  PermissionFlagsBits,
} from 'discord.js';

const TOKEN = process.env.TOKEN;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

const app = express();
app.get('/', (_req, res) => res.send('alive'));
app.listen(process.env.PORT || 3000);

// ==========================================
// 1. 自動実績用データ（AI未設定時・フォールバック用）
// ==========================================
const PRODUCTS = [
  {
    name: '〖🤖〗 制限なしAI',
    reviews: [
      '最高！',
      'ちゃんと届いた！',
      'すぐ対応してくれた！',
      '即対応あざす！',
      'また頼みます！',
    ],
  },
  {
    name: '〖🛠️〗 サーバー作成代行',
    reviews: [
      '要望通りに綺麗なサーバーを作ってもらえて最高です！',
      'ロール設定からチャンネル構成まで完璧でした！ありがとうございました！',
      '自分では作れないクオリティで感動しました！最高です。',
      '対応が早くて修正にもすぐ応じてくれました！大満足です。',
      'めちゃくちゃ見やすいサーバーになりました！またお願いします！',
    ],
  },
  {
    name: '〖💎〗 石垢バウンティ',
    reviews: [
      'ちゃんと届いた！ダイヤが大量に入ってて引き継ぎも一瞬でした！',
      '最高です。超フェス引けて大満足です！',
      '対応が早くて安心して取引できました！ありがとうございました！',
      'ちゃんと届いた！またサブ垢が欲しくなったらリピートします！',
    ],
  },
  {
    name: '〖💎〗 Fortnite課金代行',
    reviews: [
      'ちゃんと届いた！正規よりかなり安くV-Bucksをチャージできて最高です。',
      '最高です。すぐ反映されて欲しいスキンが買えました！',
      '作業がめちゃくちゃ早くて助かりました！またお願いします！',
      '対応が丁寧で信頼できます。ありがとうございました！',
    ],
  },
  {
    name: '〖🎥〗 netflix永久',
    reviews: [
      'ちゃんと届いた！4K画質で問題なく視聴できています！',
      '最高です。毎月のサブスク代がかなり浮いて助かってます！',
      'すぐにアカウント情報が届いてその日のうちに映画が見れました！',
      '対応がスピーディーで安心感があります。またお願いします！',
    ],
  },
  {
    name: '〖🎥〗 amazon-prime永久',
    reviews: [
      'ちゃんと使えてよかった！最高です。',
      'ちゃんと届いた！アニメも映画も問題なく見れてます。',
      '購入してから使えるようになるまでがとても早かったです！',
      '最高です。スマホでもテレビでも問題なく視聴できて大満足です。',
    ],
  },
  {
    name: '〖🎧〗 spotify-premium永久',
    reviews: [
      'ちゃんと届いた！広告なしでオフライン再生もバッチリ使えてます！',
      '最高です。快適すぎて感動しました！対応も早いです！',
      '問題なくプレミアム化できました！ありがとうございました！',
      '安くてすぐ使えるようになるのでコスパ抜群です。また利用します！',
    ],
  },
  {
    name: '〖🎮〗 ゲーム垢買取',
    reviews: [
      '思ったより高く売れてよかった！最高です。',
      '査定から入金までがとにかく早くて助かりました！',
      '他よりも高い金額で買い取ってもらえて大満足です！',
      '初めての売却で不安でしたが、分かりやすく案内してくれました！',
    ],
  },
  {
    name: '〖🎮〗 ヌルブロ',
    reviews: [
      'すぐ導入できて普通に動きました！最高です。',
      '対応が早くて助かりました！また利用します。',
      'ちゃんともらえて安心しました！ありがとうございます！',
      '分かりやすく案内してもらえてスムーズでした！',
    ],
  },
  {
    name: '〖🎮〗 switch・switch2ソフト',
    reviews: [
      '欲しかったソフトが無事手に入って最高です！',
      '手順も分かりやすくてスムーズでした！ありがとうございます。',
      'すぐに対応してもらえて大満足です！',
      '問題なく使えてよかったです！またお願いします！',
    ],
  },
  {
    name: '〖🎥〗 capcut-pro永久',
    reviews: [
      '有料機能が全部使えるようになって編集が捗ります！',
      '問題なく認証できました、コスパ最高です！',
      'すぐに対応してくれてすぐ使えました！ありがとうございました！',
      'ちゃんともらえて大満足です！またお願いします！',
    ],
  },
  {
    name: '〖🤖〗 オリジナルbot作成代行',
    reviews: [
      '欲しい機能を全部入れてもらえて大満足です！',
      '修正にもすぐ対応してくれて助かりました！最高です。',
      '分かりやすく説明してくれて安心してお任せできました！',
      'クオリティが高くて感動しました！また依頼します！',
    ],
  },

  { name: '〖🔞〗 ななにー', reviews: ['最高！', 'ちゃんと届いた！', 'すぐ対応してくれた！', '即対応あざす！', 'また頼みます！'] },
  { name: '〖🔞〗 もえにー', reviews: ['最高！', 'ちゃんと届いた！', 'すぐ対応してくれた！', '即対応あざす！', 'また頼みます！'] },
  { name: '〖🔞〗 日本最大級🔞サーバー', reviews: ['最高！', 'ちゃんと届いた！', 'すぐ対応してくれた！', '即対応あざす！', 'また頼みます！'] },
  { name: '〖🔞〗 JK盗撮、撮', reviews: ['最高！', 'ちゃんと届いた！', 'すぐ対応してくれた！', '即対応あざす！', 'また頼みます！'] },
  { name: '〖🔞〗 ありす〇りっく（単品）', reviews: ['最高！', 'ちゃんと届いた！', 'すぐ対応してくれた！', '即対応あざす！', 'また頼みます！'] },
  { name: '〖🔞〗 ありす〇りっく（5個セット）', reviews: ['最高！', 'ちゃんと届いた！', 'すぐ対応してくれた！', '即対応あざす！', 'また頼みます！'] },
  { name: '〖🔞〗 JKフェラ2本', reviews: ['最高！', 'ちゃんと届いた！', 'すぐ対応してくれた！', '即対応あざす！', 'また頼みます！'] },
  { name: '〖🔞〗 JKオナニー体操着', reviews: ['最高！', 'ちゃんと届いた！', 'すぐ対応してくれた！', '即対応あざす！', 'また頼みます！'] },
];


const pick = a => a[Math.floor(Math.random() * a.length)];

const ESCROW_ACHIEVEMENT_GAMES = [
  'バウンティ', 'ぷにぷに', 'モンスト', 'プロスピ', 'ファンパレ', 'イーフト',
  'ブロスタ', 'ポケポケ', 'ポケモンGO', 'ゼンゼロ', '原神',
  'ウマ娘', '学園アイドルマスター', 'パズドラ', '荒野行動', 'PUBG MOBILE',
  'Call of Duty: Mobile', 'Pokémon UNITE', 'ドラクエウォーク', '白猫プロジェクト', 'にゃんこ大戦争',
];

const ESCROW_ACHIEVEMENT_REVIEWS = [
  'スムーズな対応でとても良かったです',
  '丁寧に対応してもらえて安心しました',
  '確認から引き渡しまでスムーズでした',
  '最後まで迅速に対応していただきました',
  '仲介の説明も分かりやすくて良かったです',
  '買い手と売り手のやり取りも問題なく進みました',
  '安心して取引を終えることができました',
  '対応めっちゃ早くて最高でした！',
  '説明も分かりやすくて安心して取引できました！',
  '想像以上にスムーズで神対応でした！',
  'めちゃくちゃ丁寧に対応してくれて助かりました！',
  '無事に引き継ぎできました！ありがとうございます！',
  '対応が爆速で本当にありがたかったです！',
  '最後までしっかり対応してくれて最高です！',
  'また機会があればぜひお願いしたいです！',
  '買い手と売り手の連携も完璧で安心でした！',
  '仲介をお願いして正解でした！めっちゃ良かったです！',
];

function reviewTemplatesFor(productName = '') {
  return ['すぐに届きました', 'ちゃんと届いた！', '即対応ありがとうございます'];
}

function reviewTemplateFor(productName = '') {
  return reviewTemplatesFor(productName)[0];
}

// Discord Button customId の100文字制限を超えないようにエンコードする
function safeEncodeProductForCustomId(text, maxLen = 35) {
  const s = String(text || '');
  let out = '';
  for (const ch of s) {
    const enc = encodeURIComponent(ch);
    if (out.length + enc.length > maxLen) break;
    out += enc;
  }
  return out;
}

let FILES = [];
try {
  FILES = (await readdir('./images'))
    .filter(f => /\.(png|jpe?g|webp)$/i.test(f))
    .sort();
} catch {
  console.log('images フォルダが無い（画像なしで動作します）');
}

// ==========================================
// 2. AIによる自然なレビュー文のリアルタイム生成
// ==========================================
let recentAiReviews = [];

async function generateDynamicReview(productName, fallbackReviews) {
  if (!GEMINI_API_KEY) {
    return pick(fallbackReviews);
  }

  const styles = [
    'テンション高めの若者口調（「！」「最高」「神」などを自然に使用）',
    '丁寧で落ち着いた購入者口調（「ありがとうございました」「助かりました」など）',
    '短めでサクッとした一言レビュー（15〜25文字程度）',
    'リピーター風の感想（「今回も爆速で〜」「いつも通り安心〜」など）',
    '最初は少し不安だったけどスムーズで安心したというリアルな感想',
    'コスパの良さや対応の早さを褒める口コミ風の感想',
  ];
  const selectedStyle = pick(styles);
  const avoidText =
    recentAiReviews.length > 0
      ? `\n・直近のレビューと表現が被らないようにすること（直近例: ${recentAiReviews.join(' / ')}）`
      : '';

  const prompt =
    `あなたはDiscordの販売ショップで「${productName}」を実際に購入した一般ユーザーです。\n` +
    `以下の条件で、購入者レビューを1つだけ作成してください。\n` +
    `・口調スタイル: ${selectedStyle}\n` +
    `・文字数: 15〜45文字程度（1〜2文）\n` +
    `・商品名（「${productName}」）の特徴に合った自然な感想にすること` +
    `${avoidText}\n` +
    `・レビュー本文のみを出力し、カギカッコや前置き・絵文字の羅列は書かないこと`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 1.05,
            maxOutputTokens: 120,
          },
        }),
      }
    );

    if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
    const json = await res.json();
    const generated = json?.candidates?.[0]?.content?.parts?.[0]?.text
      ?.trim()
      ?.replace(/^[「『"']+|[」』"']+$/g, '')
      ?.replace(/\r?\n/g, ' ');

    if (generated && generated.length >= 5) {
      recentAiReviews = [generated, ...recentAiReviews].slice(0, 5);
      return generated;
    }
  } catch (e) {
    console.error('AIレビュー生成フォールバック:', e.message);
  }

  return pick(fallbackReviews);
}

// ==========================================
// 3. 永続データベース（自販機・仲介・実績カウンター保存）
// ==========================================
const store = new Map();
const dbBlockedGuilds = new Set(); // DB復元に失敗したサーバーは空データで上書きしない
const ACHIEVEMENT_COUNTER_BASE = 6236;

function getGuildData(guildId) {
  if (!store.has(guildId)) {
    store.set(guildId, {
      config: {
        staffRoleId: null,
        logChannelId: null,
        achievementChannelId: null,
        vendingAchievementChannelId: null,
        buyerRoleId: null,
        verifyRoleId: null,
        dbChannelId: null,
        faq: { payment: 'PayPay等のスタッフ確認制です。', delivery: '支払い確認後、DMまたはチケットで納品します。', refund: '返金条件は商品ごとの設定をご確認ください。', expiry: '利用期限は商品情報に記載します。', contact: 'チケットパネルからお問い合わせください。' },
        vipRoleId: null,
        vipThreshold: 10,
        vipDiscountRate: 0,
        referralReward: 0,
      },
      counts: {
        manual: ACHIEVEMENT_COUNTER_BASE,
        vending: ACHIEVEMENT_COUNTER_BASE,
      },
      machines: {},
      escrows: {},
      orders: {},
      orderSeq: 0,
      coupons: {},
      users: {},
      blacklist: {},
      backupHistory: [],
    });
  }
  const data = store.get(guildId);
  if (!data.machines) data.machines = {};
  if (!data.escrows) data.escrows = {};
  if (!data.orders) data.orders = {};
  if (!Number.isInteger(data.orderSeq)) data.orderSeq = Object.keys(data.orders).length;
  if (!data.coupons) data.coupons = {};
  if (!data.users) data.users = {};
  if (!data.blacklist) data.blacklist = {};
  if (!Array.isArray(data.backupHistory)) data.backupHistory = [];
  if (!data.config.faq) data.config.faq = { payment: 'PayPay等のスタッフ確認制です。', delivery: '支払い確認後、DMまたはチケットで納品します。', refund: '返金条件は商品ごとの設定をご確認ください。', expiry: '利用期限は商品情報に記載します。', contact: 'チケットパネルからお問い合わせください。' };
  if (data.config.vipThreshold === undefined) data.config.vipThreshold = 10;
  if (data.config.vipDiscountRate === undefined) data.config.vipDiscountRate = 0;
  if (data.config.referralReward === undefined) data.config.referralReward = 0;
  if (!data.counts) data.counts = { manual: ACHIEVEMENT_COUNTER_BASE, vending: ACHIEVEMENT_COUNTER_BASE };
  if (!Number.isFinite(Number(data.counts.manual))) data.counts.manual = ACHIEVEMENT_COUNTER_BASE;
  if (!Number.isFinite(Number(data.counts.vending))) data.counts.vending = ACHIEVEMENT_COUNTER_BASE;
  data.counts.manual = Math.max(ACHIEVEMENT_COUNTER_BASE, Math.floor(Number(data.counts.manual)));
  data.counts.vending = Math.max(ACHIEVEMENT_COUNTER_BASE, Math.floor(Number(data.counts.vending)));
  if (data.config.achievementChannelId === undefined) {
    data.config.achievementChannelId = null;
  }
  if (data.config.vendingAchievementChannelId === undefined) {
    data.config.vendingAchievementChannelId = null;
  }
  if (data.vending && Object.keys(data.vending).length > 0 && Object.keys(data.machines).length === 0) {
    const defaultId = 'vm_default';
    data.machines[defaultId] = {
      id: defaultId,
      name: '自販機',
      desc: '購入したい商品を下のメニューから選択してください。',
      items: data.vending,
      panels: data.vendingPanels || [],
    };
    delete data.vending;
    delete data.vendingPanels;
  }

  for (const machine of Object.values(data.machines)) {
    if (!machine.items) machine.items = {};
    for (const item of Object.values(machine.items)) {
      if (!Array.isArray(item.stocks)) item.stocks = [];
      item.price = Number.isFinite(Number(item.price)) ? Number(item.price) : 0;
      item.infinite = Boolean(item.infinite);
      if (!item.id) item.id = `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    }
  }

  return data;
}

const ORDER_STATES = Object.freeze({
  WAITING_PAYMENT: '支払い待ち',
  PAYMENT_REVIEW: '支払い確認中',
  PAID: '支払い済み',
  DELIVERED: '納品済み',
  CANCELLED: 'キャンセル',
  REFUNDED: '返金済み',
});
const RESERVATION_TIMEOUT_MS = 15 * 60 * 1000;
const REVIEW_REMINDER_MS = 30 * 60 * 1000; // 納品から30分後に未レビューなら1回リマインド
const FREE_REVIEW_REMINDER_MS = 10 * 60 * 1000; // 無料商品は忘れられやすいため10分後にリマインド
const SECOND_REVIEW_REMINDER_MS = 3 * 60 * 60 * 1000; // 未投稿時は3時間後に最後のリマインド
const NO_REVIEW_RECORD_MS = 12 * 60 * 60 * 1000; // 納品から12時間後にレビュー未投稿の納品記録を投稿
const ESCROW_REMINDER_MS = 6 * 60 * 60 * 1000;
const ESCROW_TIMEOUT_MS = 24 * 60 * 60 * 1000;
const escrowTimeoutTimers = new Map();

function findPendingReviewOrder(data, userId) {
  return Object.values(data.orders || {}).find(
    o => o.buyerId === userId &&
      (o.state === ORDER_STATES.DELIVERED || (Number(o.amount) === 0 && o.state === ORDER_STATES.PAID)) &&
      o.reviewRequired && !o.reviewSubmittedAt
  ) || null;
}

function scheduleReviewReminder(guild, order) {
  if (!order || !order.reviewRequired || order.reviewSubmittedAt) return;
  const sentCount = Number(order.reviewReminderCount) || (order.reviewReminderSentAt ? 1 : 0);
  if (sentCount >= 2) return;
  const baseTime = order.deliveredAt ? new Date(order.deliveredAt).getTime() : Date.now();
  const firstDelay = Number(order.amount) === 0 ? FREE_REVIEW_REMINDER_MS : REVIEW_REMINDER_MS;
  const targetTime = baseTime + (sentCount === 0 ? firstDelay : SECOND_REVIEW_REMINDER_MS);
  const delay = Math.max(5000, targetTime - Date.now());

  setTimeout(async () => {
    const data = getGuildData(guild.id);
    const current = data.orders?.[order.id];
    if (!current || current.state !== ORDER_STATES.DELIVERED || !current.reviewRequired || current.reviewSubmittedAt) return;
    const currentSentCount = Number(current.reviewReminderCount) || (current.reviewReminderSentAt ? 1 : 0);
    if (currentSentCount !== sentCount || currentSentCount >= 2) return;

    const reviewRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`open_review_modal:${guild.id}:${current.buyerId}::${current.id}`)
        .setLabel('✍️ 実績レビューを記入する')
        .setStyle(ButtonStyle.Success)
    );
    const msgContent =
      `⏰ <@${current.buyerId}> さん、商品「**${current.productName}**」（注文: **${current.id}**）の実績レビューがまだ未記入です。\n` +
      `${sentCount === 0 ? 'まず商品をお試しいただき、' : '最後のご案内です。'}下のボタンからご記入をお願いします！\n` +
      `記入後は購入者ロールの付与・次回購入の制限解除・チャンネル自動削除が行われます。`;

    let sent = false;
    if (current.channelId) {
      try {
        const ch = await guild.channels.fetch(current.channelId);
        if (ch?.isTextBased()) {
          await ch.send({ content: msgContent, components: [reviewRow] });
          sent = true;
        }
      } catch {}
    }
    if (!sent) {
      try {
        const buyer = await client.users.fetch(current.buyerId);
        await buyer.send({ content: msgContent, components: [reviewRow] });
        sent = true;
      } catch {}
    }

    if (sent) {
      current.reviewReminderSentAt = new Date().toISOString();
      current.reviewReminderCount = sentCount + 1;
      await saveGuildData(guild);
      if (current.reviewReminderCount < 2) scheduleReviewReminder(guild, current);
    }
  }, delay).unref?.();
}

function scheduleNoReviewDeliveryRecord(guild, order) {
  if (!order || !order.reviewRequired || order.reviewSubmittedAt || order.noReviewRecordPostedAt) return;
  const baseTime = order.deliveredAt ? new Date(order.deliveredAt).getTime() : Date.now();
  const delay = Math.max(5000, baseTime + NO_REVIEW_RECORD_MS - Date.now());

  setTimeout(async () => {
    const data = getGuildData(guild.id);
    const current = data.orders?.[order.id];
    if (!current || current.state !== ORDER_STATES.DELIVERED || !current.reviewRequired || current.reviewSubmittedAt || current.noReviewRecordPostedAt) return;

    let recordChannel = null;
    if (data.config.vendingAchievementChannelId) {
      try { recordChannel = await guild.channels.fetch(data.config.vendingAchievementChannelId); } catch {}
    }
    if (!recordChannel?.isTextBased() && current.channelId) {
      try { recordChannel = await guild.channels.fetch(current.channelId); } catch {}
    }
    if (!recordChannel?.isTextBased()) return;

    const buyer = await client.users.fetch(current.buyerId).catch(() => null);
    const isVendingAchievementChannel = Boolean(
      data.config.vendingAchievementChannelId &&
      recordChannel.id === data.config.vendingAchievementChannelId
    );
    const embed = new EmbedBuilder()
      .setColor(0x95A5A6)
      .setTitle('📦 自販機納品記録')
      .setDescription('レビュー未投稿のため、納品記録のみ自動作成されました。')
      .addFields(
        { name: '購入者', value: `<@${current.buyerId}>`, inline: true },
        { name: '商品', value: String(current.productName || '不明'), inline: true },
        { name: '注文番号', value: String(current.id), inline: true },
        { name: '状態', value: '納品済み / レビュー未投稿', inline: false },
      )
      .setFooter({ text: 'この投稿は購入者のレビューではありません' });
    if (buyer) embed.setThumbnail(buyer.displayAvatarURL({ extension: 'png', size: 256 }));

    await recordChannel.send({ embeds: [embed] });
    if (isVendingAchievementChannel) await bumpAchievementCounter(guild, recordChannel, 'vending');
    current.noReviewRecordPostedAt = new Date().toISOString();
    await saveGuildData(guild);
  }, delay).unref?.();
}

function nextOrderNumber(data) {
  data.orderSeq = (Number(data.orderSeq) || 0) + 1;
  return `ORD-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${String(data.orderSeq).padStart(5, '0')}`;
}

function scheduleEscrowTimeout(guild, channelId, escrow) {
  if (!guild || !channelId || !escrow || escrow.step >= 6) return;
  const key = `${guild.id}:${channelId}`;
  const previous = escrowTimeoutTimers.get(key);
  if (previous) {
    clearTimeout(previous.reminder);
    clearTimeout(previous.timeout);
  }

  const baseTime = new Date(escrow.lastProgressAt || escrow.createdAt || Date.now()).getTime();
  const reminderDelay = Math.max(5000, baseTime + ESCROW_REMINDER_MS - Date.now());
  const timeoutDelay = Math.max(5000, baseTime + ESCROW_TIMEOUT_MS - Date.now());

  const reminder = setTimeout(async () => {
    const data = getGuildData(guild.id);
    const current = data.escrows?.[channelId];
    if (!current || current.step >= 6 || current.escrowReminderSentAt) return;
    try {
      const channel = await guild.channels.fetch(channelId);
      if (channel?.isTextBased()) {
        await channel.send({ embeds: [buildEscrowNoticeEmbed(
          '⏰ 仲介の進行確認',
          'この仲介は一定時間進行していません。買い手・売り手・オーナーは、現在のステップに必要な作業を確認してください。\n\n24時間経過すると期限切れとして自動キャンセルされます。',
          0xF1C40F,
        )] });
      }
    } catch {}
    current.escrowReminderSentAt = new Date().toISOString();
    await saveGuildData(guild);
  }, reminderDelay);

  const timeout = setTimeout(async () => {
    const data = getGuildData(guild.id);
    const current = data.escrows?.[channelId];
    if (!current || current.step >= 6) return;
    current.step = 7;
    current.cancelledAt = new Date().toISOString();
    current.cancelledReason = '24時間進行なし';
    await saveGuildData(guild);
    try {
      const channel = await guild.channels.fetch(channelId);
      if (channel?.isTextBased()) {
        try {
          const panel = await channel.messages.fetch(current.panelMessageId);
          await panel.edit({ embeds: [buildEscrowStatusEmbed(current)], components: buildEscrowButtons(guild.id, channelId, current) });
        } catch {}
        await channel.send({ embeds: [buildEscrowNoticeEmbed(
          '⚠️ 仲介を自動キャンセルしました',
          '24時間進行がなかったため、仲介を自動キャンセルしました。\n\n支払い済みの場合は、オーナー・スタッフへ返金対応を確認してください。',
          0xE74C3C,
        )] });
      }
    } catch {}
    escrowTimeoutTimers.delete(key);
  }, timeoutDelay);

  reminder.unref?.();
  timeout.unref?.();
  escrowTimeoutTimers.set(key, { reminder, timeout });
}

function isStaffMember(interaction, data) {
  return Boolean(interaction.member?.permissions?.has(PermissionFlagsBits.Administrator) ||
    (data.config.staffRoleId && interaction.member?.roles?.cache?.has(data.config.staffRoleId)));
}

function canCloseTicket(interaction, data) {
  if (isStaffMember(interaction, data)) return true;
  const ch = interaction.channel;
  if (!ch) return false;
  const userId = interaction.user.id;
  // 仲介チケット（買い手・売り手）
  const escrow = data.escrows?.[ch.id];
  if (escrow && (escrow.buyerId === userId || escrow.sellerId === userId)) return true;
  // 自販機購入チケット（注文データから判定）
  const orderByChannel = Object.values(data.orders || {}).find(o => o.channelId === ch.id);
  if (orderByChannel && orderByChannel.buyerId === userId) return true;
  // 販売・買取・質問・自販機の topic 末尾（:userId）から判定
  const topic = ch.topic || '';
  if (topic.endsWith(`:${userId}`)) return true;
  return false;
}

async function sendLog(guild, content, embeds = [], components = []) {
  const data = getGuildData(guild.id);
  if (!data.config.logChannelId) return;
  try {
    const channel = await guild.channels.fetch(data.config.logChannelId);
    if (channel) await channel.send({ content, embeds, components });
  } catch (error) {
    console.error('ログ送信失敗:', error.message);
  }
}

async function returnReservedStock(guild, order) {
  if (!order || order.stockReturned || order.infinite) return;
  const data = getGuildData(guild.id);
  const machine = data.machines[order.machineId];
  const item = machine?.items?.[order.itemId];
  if (item) {
    item.stocks = Array.isArray(item.stocks) ? item.stocks : [];
    item.stocks.unshift(order.reservedContent);
    order.stockReturned = true;
    await saveGuildData(guild);
    await refreshMachinePanels(guild, machine);
  }
}

function scheduleOrderExpiry(guild, order) {
  const parsedExpiry = order.reservationExpiresAt ? new Date(order.reservationExpiresAt).getTime() : NaN;
  const expiry = Number.isFinite(parsedExpiry) ? parsedExpiry : Date.now() + RESERVATION_TIMEOUT_MS;
  const delay = Math.max(1000, expiry - Date.now());
  setTimeout(async () => {
    const current = getGuildData(guild.id).orders?.[order.id];
    if (!current || current.state !== ORDER_STATES.WAITING_PAYMENT) return;
    current.state = ORDER_STATES.CANCELLED;
    current.cancelReason = '支払い確認期限切れ';
    current.updatedAt = new Date().toISOString();
    await returnReservedStock(guild, current);
    await sendLog(guild, `⏱️ 注文自動キャンセル | 注文番号: **${current.id}** | 理由: 支払い確認期限切れ`);
    await saveGuildData(guild);
  }, delay).unref?.();
}

function buildOrderStaffButtons(order) {
  const rows = [];
  if ([ORDER_STATES.WAITING_PAYMENT, ORDER_STATES.PAYMENT_REVIEW].includes(order.state)) {
    rows.push(new ButtonBuilder().setCustomId(`order_payment:${order.id}`).setLabel('✅ 支払いを認証').setStyle(ButtonStyle.Success));
  }
  if (order.state === ORDER_STATES.PAID) {
    rows.push(new ButtonBuilder().setCustomId(`order_deliver:${order.id}`).setLabel('📦 納品を再送').setStyle(ButtonStyle.Primary));
  }
  if ([ORDER_STATES.WAITING_PAYMENT, ORDER_STATES.PAYMENT_REVIEW].includes(order.state)) {
    rows.push(new ButtonBuilder().setCustomId(`order_cancel:${order.id}`).setLabel('キャンセル').setStyle(ButtonStyle.Danger));
  }
  if (order.state === ORDER_STATES.DELIVERED || order.state === ORDER_STATES.PAID) {
    rows.push(new ButtonBuilder().setCustomId(`order_refund:${order.id}`).setLabel('返金済み').setStyle(ButtonStyle.Secondary));
  }
  return rows.length ? [new ActionRowBuilder().addComponents(rows)] : [];
}

function buildOrderComponents(order) {
  // 無料商品（0円 / クーポンで0円）は「実績記入」と「チケットを削除」の2ボタンだけにする
  if (Number(order.amount) === 0) {
    return [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`open_review_modal:${order.guildId}:${order.buyerId}::${order.id}`)
          .setLabel('✍️ 実績レビューを記入する')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('ticket_close_btn')
          .setLabel('🗑️ チケットを削除')
          .setStyle(ButtonStyle.Danger),
      ),
      new ActionRowBuilder().addComponents(
        ...reviewTemplatesFor(order.productName).map((template, index) =>
          new ButtonBuilder()
            .setCustomId(`review_template:${order.guildId}:${order.buyerId}:${order.id}:${index}`)
            .setLabel(`定型文${index + 1}：${template}`)
            .setStyle(ButtonStyle.Secondary)
        )
      ),
    ];
  }

  const components = buildOrderStaffButtons(order);

  // 納品済みのときだけ、購入者に必要な実績レビューを表示する
  if (order.state === ORDER_STATES.DELIVERED) {
    const review = new ButtonBuilder()
      .setCustomId(`open_review_modal:${order.guildId}:${order.buyerId}::${order.id}`)
      .setLabel('✍️ 実績レビューを記入する')
      .setStyle(ButtonStyle.Success);
    components.push(new ActionRowBuilder().addComponents(review));
  }

  return components;
}

function buildOrderBuyerRow(order) {
  const buttons = [
    new ButtonBuilder()
      .setCustomId(`order_payment_url:${order.id}`)
      .setLabel('💴 PayPay URLを送る（購入者）')
      .setStyle(ButtonStyle.Primary),
  ];
  if (order.state === ORDER_STATES.WAITING_PAYMENT && !order.pointsAppliedAt && !order.pointOnly) {
    buttons.unshift(new ButtonBuilder()
      .setCustomId(`order_points_pay:${order.id}`)
      .setLabel(`🪙 ポイントを使う（${normalizePoints(order.pointsBefore ?? 0)}pt）`)
      .setStyle(ButtonStyle.Success));
  }
  if (order.state === ORDER_STATES.WAITING_PAYMENT && !order.couponCode) {
    buttons.push(
      new ButtonBuilder()
        .setCustomId(`order_coupon_btn:${order.id}`)
        .setLabel('🎟️ クーポンを適用')
        .setStyle(ButtonStyle.Secondary),
    );
  }
  return new ActionRowBuilder().addComponents(buttons);
}

function buildOrderEmbed(order) {
  const priceValue = order.couponCode
    ? `**${Number(order.amount).toLocaleString('ja-JP')}円**（\`${order.couponCode}\` で -${Number(order.discount || 0).toLocaleString('ja-JP')}円）`
    : `${Number(order.amount).toLocaleString('ja-JP')}円`;
  return new EmbedBuilder().setColor(order.state === ORDER_STATES.DELIVERED ? 0x2ECC71 : 0xF1C40F)
    .setTitle(`🧾 注文 ${order.id}`)
    .addFields(
      { name: '購入者', value: `<@${order.buyerId}>`, inline: true },
      { name: '商品', value: order.productName, inline: true },
      { name: '金額', value: priceValue, inline: true },
      { name: '状態', value: order.state, inline: true },
      { name: 'ポイント残高（購入時）', value: `${normalizePoints(order.pointsBefore ?? 0)} pt`, inline: true },
      { name: '今回利用ポイント', value: `${normalizePoints(order.pointsUsed ?? 0)} pt`, inline: true },
      { name: '今回獲得ポイント', value: `${normalizePoints(order.pointsEarned ?? pointsForPurchase(order.originalAmount ?? order.amount))} pt`, inline: true },
      { name: '購入日時', value: `<t:${Math.floor(new Date(order.createdAt).getTime() / 1000)}:f>`, inline: true },
      { name: '担当スタッフ', value: order.handledBy ? `<@${order.handledBy}>` : '未対応', inline: true },
    );
}

function splitDeliveryText(text, maxLength = 1900) {
  const value = String(text ?? '');
  if (value.length <= maxLength) return [value];
  const chunks = [];
  for (let i = 0; i < value.length; i += maxLength) chunks.push(value.slice(i, i + maxLength));
  return chunks;
}

async function sendDeliveryMessages(target, messages, components) {
  for (let i = 0; i < messages.length; i += 1) {
    const prefix = messages.length > 1 ? `📦 納品データ（${i + 1}/${messages.length}）\n` : '';
    await target.send({ content: `${prefix}${messages[i]}`, ...(i === 0 && components ? { components } : {}) });
  }
}

async function deliverOrderToBuyer(guild, order, mode = 'auto') {
  if (order.deliveryCompletedAt) return true;
  const reviewRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`open_review_modal:${guild.id}:${order.buyerId}::${order.id}`)
      .setLabel('✍️ 実績レビューを書く')
      .setStyle(ButtonStyle.Success),
  );
  const content = String(order.reservedContent ?? '');
  const deliveryMessages = splitDeliveryText(`📦 注文 **${order.id}** の納品データです\n\n${content}`);
  if (mode === 'both') {
    let dmSent = false;
    let channelSent = false;

    try {
      const buyer = await client.users.fetch(order.buyerId);
      await sendDeliveryMessages(buyer, deliveryMessages, [reviewRow]);
      dmSent = true;
      order.dmDeliveredAt = new Date().toISOString();
    } catch (err) {
      console.error('支払い認証後のDM納品失敗:', err);
    }

    try {
      const orderChannel = order.channelId ? await guild.channels.fetch(order.channelId) : null;
      if (orderChannel?.isTextBased()) {
        const channelMessages = splitDeliveryText(`📦 <@${order.buyerId}> さんの注文 **${order.id}** の納品データです\n\n${content}`);
        await sendDeliveryMessages(orderChannel, channelMessages, [reviewRow]);
        channelSent = true;
        order.ticketDeliveredAt = new Date().toISOString();
      }
    } catch (err) {
      console.error('支払い認証後のチケット納品失敗:', err);
    }

    if (!dmSent && !channelSent) {
      throw new Error('DMと購入チケットの両方への納品に失敗しました');
    }
    order.deliveryAttemptedAt = order.deliveryAttemptedAt || new Date().toISOString();
    order.deliveryMethod = dmSent && channelSent
      ? 'DM・購入チケット両方'
      : dmSent
        ? 'DM（チケット送信失敗）'
        : '購入チケット（DM拒否）';
  } else {
  try {
    if (mode === 'channel') throw new Error('注文チャンネル納品を選択');
    const buyer = await client.users.fetch(order.buyerId);
    await sendDeliveryMessages(buyer, deliveryMessages, [reviewRow]);
    order.dmDeliveredAt = new Date().toISOString();
  } catch (err) {
    console.error('DM納品失敗:', err);
    if (mode === 'dm') throw err;
    const orderChannel = order.channelId ? await guild.channels.fetch(order.channelId) : null;
    if (!orderChannel?.isTextBased()) throw new Error('DM送信と注文チャンネル納品の両方に失敗しました');
    const channelMessages = splitDeliveryText(`⚠️ <@${order.buyerId}> さんのDMを受信できないため、この購入チャンネル内で納品します。\n\n${content}`);
    await sendDeliveryMessages(orderChannel, channelMessages, [reviewRow]);
    order.deliveryMethod = '注文チャンネル（DM拒否）';
    order.ticketDeliveredAt = new Date().toISOString();
  }
  }
  const data = getGuildData(guild.id);
  const buyerData = getUserData(data, order.buyerId);
  buyerData.purchases++;
  order.purchasedAt = new Date().toISOString();
  order.deliveredAt = order.deliveredAt || new Date().toISOString();
  order.deliveryCompletedAt = new Date().toISOString();
  if (!order.pointsAwardedAt) {
    const earned = normalizePoints(order.pointsEarned ?? pointsForPurchase(order.originalAmount ?? order.itemPrice ?? order.amount));
    order.pointsEarned = earned;
    if (earned > 0) {
      buyerData.points += earned;
      buyerData.pointsEarned += earned;
    }
    order.pointsAwardedAt = new Date().toISOString();
  }
  order.reviewRequired = true; // この更新以降の納品分は実績レビュー必須
  scheduleReviewReminder(guild, order);
  scheduleNoReviewDeliveryRecord(guild, order);
  if (data.config.vipRoleId && buyerData.purchases >= (data.config.vipThreshold || 10)) {
    try {
      const member = await guild.members.fetch(order.buyerId);
      await member.roles.add(data.config.vipRoleId);
    } catch {}
  }
  return true;
}

function getUserData(data, userId) {
  if (!data.users[userId]) data.users[userId] = { purchases: 0, points: 0, pointsEarned: 0, pointsSpent: 0, referralCode: `REF-${userId.slice(-6)}`, referredBy: null, referrals: [], couponUses: {} };
  const user = data.users[userId];
  if (!Number.isFinite(Number(user.points))) user.points = 0;
  if (!Number.isFinite(Number(user.pointsEarned))) user.pointsEarned = 0;
  if (!Number.isFinite(Number(user.pointsSpent))) user.pointsSpent = 0;
  if (!user.couponUses) user.couponUses = {};
  if (!user.referrals) user.referrals = [];
  return user;
}

function normalizePoints(value) {
  return Math.max(0, Math.floor(Number(value) || 0));
}

function pointsForPurchase(amount) {
  return Math.floor(Math.max(0, Number(amount) || 0) * 0.5);
}

function isBlacklisted(data, userId) { return Boolean(data.blacklist[userId]); }
function productInfo(item) {
  return [
    item.description ? `説明: ${item.description}` : '',
    item.usage ? `利用方法: ${item.usage}` : '',
    item.expiry ? `利用期限: ${item.expiry}` : '',
    item.notice ? `注意事項: ${item.notice}` : '',
    item.refundCondition ? `返金条件: ${item.refundCondition}` : '',
  ].filter(Boolean).join('\n');
}
function applyCoupon(data, userId, code, amount) {
  if (!code) return { amount, coupon: null };
  const normalized = String(code).trim().toUpperCase();
  const coupon = data.coupons[normalized];
  const user = getUserData(data, userId);
  if (!coupon || !coupon.enabled || (coupon.expiresAt && Date.now() > new Date(coupon.expiresAt).getTime()) || coupon.usedCount >= coupon.maxUses || (user.couponUses[normalized] || 0) >= coupon.perUserLimit) return { amount, coupon: null };
  const discount = coupon.type === 'rate' ? Math.floor(amount * coupon.value / 100) : Math.min(amount, coupon.value);
  return { amount: Math.max(0, amount - discount), coupon };
}

async function applyOrderCoupon(guild, order, userId, rawCode) {
  const data = getGuildData(guild.id);
  if (!order || order.buyerId !== userId) {
    return { ok: false, error: '❌ この注文の購入者だけがクーポンを適用できます。' };
  }
  if (order.state !== ORDER_STATES.WAITING_PAYMENT) {
    return { ok: false, error: '❌ この注文は支払い待ちではないためクーポンを適用できません。' };
  }
  if (order.couponCode) {
    return { ok: false, error: `⚠️ この注文にはすでにクーポン「**${order.couponCode}**」が適用されています。` };
  }

  const code = String(rawCode || '').trim().toUpperCase();
  const coupon = data.coupons[code];
  const user = getUserData(data, userId);
  if (!coupon) {
    return { ok: false, error: `❌ クーポンコード「**${code || '(空欄)'}**」は見つかりませんでした。` };
  }
  if (!coupon.enabled) {
    return { ok: false, error: '❌ このクーポンは現在停止されています。' };
  }
  if (coupon.expiresAt && Date.now() > new Date(coupon.expiresAt).getTime()) {
    return { ok: false, error: '❌ このクーポンは有効期限が切れています。' };
  }
  if (coupon.usedCount >= coupon.maxUses) {
    return { ok: false, error: '❌ このクーポンは使用回数の上限に達しています。' };
  }
  if ((user.couponUses[code] || 0) >= coupon.perUserLimit) {
    return { ok: false, error: '❌ このクーポンはあなたの使用回数上限に達しています。' };
  }

  const beforeAmount = Number(order.amount);
  const discount = coupon.type === 'rate'
    ? Math.floor(beforeAmount * coupon.value / 100)
    : Math.min(beforeAmount, coupon.value);

  order.originalAmount = order.originalAmount ?? beforeAmount;
  order.discount = (Number(order.discount) || 0) + discount;
  order.couponCode = code;
  order.amount = Math.max(0, beforeAmount - discount);
  order.updatedAt = new Date().toISOString();
  coupon.usedCount = (Number(coupon.usedCount) || 0) + 1;
  user.couponUses[code] = (user.couponUses[code] || 0) + 1;

  let freeDelivered = false;
  if (Number(order.amount) === 0) {
    order.state = ORDER_STATES.PAID;
    order.reviewRequired = true;
    try {
      await deliverOrderToBuyer(guild, order);
      order.state = ORDER_STATES.DELIVERED;
      order.updatedAt = new Date().toISOString();
      freeDelivered = true;
    } catch (err) {
      console.error('クーポン0円自動納品エラー:', err);
    }
  }

  await saveGuildData(guild);
  await sendLog(
    guild,
    `🎟️ クーポン適用 | **${order.id}** | 購入者: <@${userId}> | コード: **${code}** | ${beforeAmount.toLocaleString('ja-JP')}円 → **${order.amount.toLocaleString('ja-JP')}円**（-${discount.toLocaleString('ja-JP')}円）${Number(order.amount) === 0 ? ' [実績投稿後に自動納品]' : ''}`
  );

  return { ok: true, code, beforeAmount, discount, freeDelivered };
}

function buildFaqEmbed(data) {
  return new EmbedBuilder().setColor(0x5865F2).setTitle('❓ FAQ').addFields(
    { name: '支払い方法', value: data.config.faq.payment || '未設定' },
    { name: '納品方法', value: data.config.faq.delivery || '未設定' },
    { name: '返金について', value: data.config.faq.refund || '未設定' },
    { name: '利用期限', value: data.config.faq.expiry || '未設定' },
    { name: '問い合わせ方法', value: data.config.faq.contact || '未設定' },
  );
}
function dashboardEmbed(guild, data) {
  const today = new Date().toDateString();
  const orders = Object.values(data.orders);
  const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === today);
  const sales = todayOrders.filter(o => [ORDER_STATES.PAID, ORDER_STATES.DELIVERED].includes(o.state)).reduce((n,o)=>n+Number(o.amount),0);
  const out = Object.values(data.machines).flatMap(m => Object.values(m.items || {}).filter(i => !i.infinite && (!i.stocks || i.stocks.length === 0)).map(i=>i.name));
  return new EmbedBuilder().setColor(0x3498DB).setTitle('📊 管理者ダッシュボード').addFields(
    { name: '本日の売上', value: `${sales.toLocaleString('ja-JP')}円`, inline: true },
    { name: '未対応チケット/注文', value: String(orders.filter(o => !o.handledBy && ![ORDER_STATES.DELIVERED, ORDER_STATES.CANCELLED, ORDER_STATES.REFUNDED].includes(o.state)).length), inline: true },
    { name: '支払い待ち', value: String(orders.filter(o=>o.state===ORDER_STATES.WAITING_PAYMENT).length), inline: true },
    { name: '納品待ち', value: String(orders.filter(o=>o.state===ORDER_STATES.PAID).length), inline: true },
    { name: '在庫切れ商品', value: out.join('、') || 'なし', inline: false },
    { name: '手動実績数', value: String(data.counts.manual ?? ACHIEVEMENT_COUNTER_BASE), inline: true },
    { name: '自販機実績数', value: String(data.counts.vending ?? ACHIEVEMENT_COUNTER_BASE), inline: true },
  ).setFooter({ text: `${guild.name} | 更新: ${new Date().toLocaleString('ja-JP')}` });
}

async function saveGuildData(guild) {
  if (dbBlockedGuilds.has(guild.id)) {
    console.warn(`[保存ブロック] ${guild.name} はDB復元に失敗しているため上書きを中止しました`);
    return;
  }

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

  // 起動失敗や復元漏れで空の自販機データを既存バックアップへ上書きしない。
  if (Object.keys(data.machines || {}).length === 0) {
    try {
      const recent = await dbChannel.messages.fetch({ limit: 5 });
      const previous = recent.find(m => m.author.id === guild.client.user.id && m.attachments.size > 0);
      if (previous) {
        const previousJson = await (await fetch(previous.attachments.first().url)).json();
        if (Object.keys(previousJson?.machines || {}).length > 0) {
          console.error(`[保存ブロック] ${guild.name}: 現在の自販機データが空のため既存商品を保護しました`);
          return;
        }
      }
    } catch (e) {
      console.error(`[保存ブロック] ${guild.name}: 既存自販機データの確認に失敗しました`, e.message);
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
    if (!data._lastBackupArchiveAt || Date.now() - data._lastBackupArchiveAt > 60 * 60 * 1000) {
      const archive = await dbChannel.send({ content: `📦 過去バックアップ（${new Date().toISOString()}）`, files: [new AttachmentBuilder(buf, { name: `db-${Date.now()}.json` })] });
      data._lastBackupArchiveAt = Date.now(); data.backupHistory = [...(data.backupHistory || []), archive.id].slice(-10);
    }
  } catch (e) {
    console.error('DB保存エラー:', e);
    try { await sendLog(guild, `⚠️ データベース保存に失敗しました: ${e.message}`); } catch {}
  }
}

async function loadAllGuildData(client) {
  for (const guild of client.guilds.cache.values()) {
    const dbChannel = guild.channels.cache.find(c => c.name === 'bot-database' && c.type === ChannelType.GuildText);
    if (!dbChannel) continue;
    try {
      const msgs = await dbChannel.messages.fetch({ limit: 20 });
      const candidates = [...msgs.values()].filter(
        m => m.author.id === client.user.id && m.attachments.size > 0
      );
      if (candidates.length === 0) continue;

      let restored = null;
      for (const msg of candidates) {
        try {
          const url = msg.attachments.first().url;
          const res = await fetch(url);
          if (!res.ok) continue;
          const parsed = await res.json();
          if (parsed && typeof parsed === 'object') {
            restored = parsed;
            break;
          }
        } catch {}
      }

      if (!restored) {
        dbBlockedGuilds.add(guild.id);
        console.error(`[DB復元失敗] ${guild.name}: 有効なJSONが見つからないため上書きを保護しました`);
        continue;
      }

      if (!restored.config) restored.config = {};
      restored.config.dbChannelId = dbChannel.id;
      store.set(guild.id, restored);
      getGuildData(guild.id);
      dbBlockedGuilds.delete(guild.id);
      console.log(`[DB復元] ${guild.name} のデータを読み込みました（自販機数: ${Object.keys(restored.machines || {}).length}）`);
    } catch (e) {
      dbBlockedGuilds.add(guild.id);
      console.error(`[DB復元失敗] ${guild.name}:`, e);
    }
  }
}

// ==========================================
// 3b. 実績チャンネル名カウンター（レート制限対策付き）
// ==========================================
const renameQueue = new Map();
const RENAME_COOLDOWN_MS = 5 * 60 * 1000;

function formatCounterChannelName(currentName, count) {
  const base = currentName.replace(/-\d+$/, '');
  const suffix = `-${count}`;
  const maxBaseLen = Math.max(1, 100 - suffix.length);
  return `${base.slice(0, maxBaseLen)}${suffix}`;
}

async function flushRename(channelId) {
  const entry = renameQueue.get(channelId);
  if (!entry) return;
  entry.timer = null;

  try {
    const freshCh = await entry.channel.guild.channels.fetch(channelId);
    if (freshCh && freshCh.name !== entry.targetName) {
      await freshCh.setName(entry.targetName, '実績カウンター更新');
      entry.lastEdit = Date.now();
    }
  } catch (e) {
    console.error('実績チャンネル名更新失敗:', e.message);
  }
}

async function bumpAchievementCounter(guild, channel, kind = 'manual') {
  if (!guild || !channel) return;
  const data = getGuildData(guild.id);
  const key = kind === 'vending' ? 'vending' : 'manual';
  data.counts[key] = Math.max(ACHIEVEMENT_COUNTER_BASE, Number(data.counts[key]) || ACHIEVEMENT_COUNTER_BASE) + 1;
  const nextCount = data.counts[key];
  await saveGuildData(guild);

  const nextName = formatCounterChannelName(channel.name, nextCount);
  const prev = renameQueue.get(channel.id) || { channel, targetName: nextName, timer: null, lastEdit: 0 };
  prev.channel = channel;
  prev.targetName = nextName;

  const elapsed = Date.now() - prev.lastEdit;
  const waitMs = elapsed >= RENAME_COOLDOWN_MS ? 1500 : RENAME_COOLDOWN_MS - elapsed;

  if (!prev.timer) {
    prev.timer = setTimeout(() => flushRename(channel.id), waitMs);
  }
  renameQueue.set(channel.id, prev);
}

// ==========================================
// 4. 実績送信ロジック（AI文章生成＋アイコン＋スクショ対応）
// ==========================================
let recentProducts = [];
let recentBuyers = [];

function pickWithoutRecent(list, recentList, getKey) {
  const filtered = list.filter(item => !recentList.includes(getKey(item)));
  const pool = filtered.length > 0 ? filtered : list;
  return pick(pool);
}

async function sendAchievement(channel, fallbackUser, custom = null, counterKind = 'manual') {
  let productName, reviewText, rating, buyerUser;
  let sellerUser = null;
  let screenshotAttachment = null;
  const escrowAchievement = custom?.achievementType === 'escrow';

  if (custom) {
    productName = escrowAchievement ? pick(ESCROW_ACHIEVEMENT_GAMES) : custom.productName;
    reviewText = escrowAchievement ? pick(ESCROW_ACHIEVEMENT_REVIEWS) : custom.reviewText;
    rating = escrowAchievement ? 5 : custom.rating;
    buyerUser = custom.buyerUser || fallbackUser;
    screenshotAttachment = custom.screenshot || null;
    if (escrowAchievement && custom.escrowData) {
      productName = custom.escrowData.itemName || productName;
      reviewText = custom.reviewText || reviewText;
      rating = custom.rating || 5;
      sellerUser = custom.sellerUser || fallbackUser;
    }
    if (custom.randomBuyer || escrowAchievement) {
      try {
        const members = await channel.guild.members.fetch();
        const pool = [...members.values()].filter(member => !member.user.bot);
        if (pool.length) {
          const pickedMember = pickWithoutRecent(pool, recentBuyers, member => member.id);
          buyerUser = pickedMember.user;

          if (escrowAchievement) {
            const sellerPool = pool.filter(member => member.id !== buyerUser.id);
            sellerUser = (sellerPool.length > 0 ? pick(sellerPool) : pickedMember).user;
          }
        }
      } catch {}
      recentBuyers = [buyerUser.id, ...recentBuyers].slice(0, 2);
    }
    if (escrowAchievement && !sellerUser) sellerUser = fallbackUser;
  } else {
    const p = pickWithoutRecent(PRODUCTS, recentProducts, item => item.name);
    recentProducts = [p.name, ...recentProducts].slice(0, 3);
    productName = p.name;
    reviewText = await generateDynamicReview(p.name, p.reviews);
    rating = pick([5, 5, 5, 5, 4]);

    buyerUser = fallbackUser;
    try {
      const members = await channel.guild.members.fetch();
      const pool = [...members.values()].filter(m => !m.user.bot);
      if (pool.length) {
        const pickedMember = pickWithoutRecent(pool, recentBuyers, m => m.id);
        buyerUser = pickedMember.user;
      }
    } catch {}
    recentBuyers = [buyerUser.id, ...recentBuyers].slice(0, 2);
  }

  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const time = new Date().toLocaleTimeString('ja-JP', {
    timeZone: 'Asia/Tokyo',
    hour: '2-digit',
    minute: '2-digit',
  });

  const embed = new EmbedBuilder()
    .setColor(0xF1C40F)
    .setTitle(escrowAchievement ? '🤝 仲介実績' : '💰 販売実績')
    .addFields(
      ...(escrowAchievement
        ? [
            { name: 'サーバー', value: channel.guild.name, inline: false },
            { name: '買い手', value: `<@${buyerUser.id}>`, inline: false },
            { name: '売り手', value: `<@${sellerUser?.id || fallbackUser.id}>`, inline: false },
            { name: '取引内容', value: productName, inline: false },
            { name: '感想', value: `${stars}\n${reviewText}`, inline: false },
          ]
        : [
            { name: 'サーバー', value: channel.guild.name, inline: false },
            { name: '購入者', value: `<@${buyerUser.id}>`, inline: false },
            { name: '商品', value: productName, inline: false },
            { name: 'レビュー', value: `${stars}\n${reviewText}`, inline: false },
          ])
    )
    .setFooter({ text: `全サーバーの${escrowAchievement ? '仲介' : '販売'}実績 | 今日 ${time}` });

  const payload = { embeds: [embed] };

  if (custom && !custom.randomImage) {
    const avatarUrl = buyerUser.displayAvatarURL({ extension: 'png', size: 256 });
    embed.setThumbnail(avatarUrl);

    if (screenshotAttachment && screenshotAttachment.url) {
      embed.setImage(screenshotAttachment.url);
    }
  } else if (FILES.length > 0) {
    const imgName = pick(FILES);
    embed.setThumbnail(`attachment://${imgName}`);
    const file = new AttachmentBuilder(await readFile(`./images/${imgName}`), { name: imgName });
    payload.files = [file];
  }

  await channel.send(payload);
  await bumpAchievementCounter(channel.guild, channel, counterKind);
}

// ==========================================
// 5. 「実績を記入（手動）」モーダル（担当者なし）
// ==========================================
function buildReviewModal(guildId, defaultProductName = '', orderId = '', defaultReviewText = '') {
  const modal = new ModalBuilder()
    .setCustomId(`review_submit_modal:${guildId}:${orderId}`)
    .setTitle('実績を記入（手動）');

  const productInput = new TextInputBuilder()
    .setCustomId('rev_product')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('例：ご購入した商品名')
    .setRequired(true);

  if (defaultProductName) {
    productInput.setValue(defaultProductName.slice(0, 100));
  }

  const ratingSelect = new StringSelectMenuBuilder()
    .setCustomId('rev_rating')
    .setPlaceholder('選択する')
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      { label: '★', value: '1', emoji: '⭐' },
      { label: '★★', value: '2', emoji: '⭐' },
      { label: '★★★', value: '3', emoji: '⭐' },
      { label: '★★★★', value: '4', emoji: '⭐' },
      { label: '★★★★★', value: '5', emoji: '⭐' },
    );

  const reviewInput = new TextInputBuilder()
    .setCustomId('rev_comment')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('例：ちゃんと届いた！最高です。必要なら書き換えてください。')
    .setMaxLength(500)
    .setRequired(true);

  reviewInput.setValue((defaultReviewText || reviewTemplateFor(defaultProductName)).slice(0, 500));

  const fileUpload = new FileUploadBuilder()
    .setCustomId('rev_screenshot')
    .setMinValues(0)
    .setMaxValues(1)
    .setRequired(false);

  modal.addLabelComponents(
    new LabelBuilder()
      .setLabel('商品名を記入')
      .setDescription('購入した商品の名前を入力してください。入力した文字がそのまま商品名になります。')
      .setTextInputComponent(productInput),
    new LabelBuilder()
      .setLabel('★評価1〜5')
      .setDescription('商品に付ける星の数を選択してください。')
      .setStringSelectMenuComponent(ratingSelect),
    new LabelBuilder()
      .setLabel('感想')
      .setDescription('購入した感想を簡単に記入してください。')
      .setTextInputComponent(reviewInput),
    new LabelBuilder()
      .setLabel('スクリーンショット')
      .setDescription('任意です。アップロードしなくても投稿できます。')
      .setFileUploadComponent(fileUpload)
  );

  return modal;
}

async function completeReviewSubmission({ interaction, targetGuild, gData, postChannel, reviewOrderId, productName, reviewText, rating = 5 }) {
  await sendAchievement(
    postChannel,
    interaction.user,
    { productName, reviewText, rating, buyerUser: interaction.user },
    'manual'
  );

  let buyerRoleGranted = false;
  if (gData.config.buyerRoleId) {
    try {
      const member = await targetGuild.members.fetch(interaction.user.id);
      if (!member.roles.cache.has(gData.config.buyerRoleId)) {
        await member.roles.add(gData.config.buyerRoleId);
        buyerRoleGranted = true;
      }
    } catch (err) {
      console.error('購入者ロール自動付与失敗:', err);
    }
  }

  const reviewOrder = reviewOrderId ? gData.orders?.[reviewOrderId] : null;
  if (reviewOrder) {
    reviewOrder.reviewSubmittedAt = new Date().toISOString();
    await saveGuildData(targetGuild);
    if (reviewOrder.channelId) {
      setTimeout(async () => {
        try {
          const ch = await targetGuild.channels.fetch(reviewOrder.channelId);
          await ch.delete('実績レビュー投稿完了');
        } catch {}
      }, 5000);
    }
  }

  return buyerRoleGranted;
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
// 6. 自販機パネル生成＆対象自販機の全パネル更新
// ==========================================
function isItemAvailable(item) {
  return item && item.stocks.length > 0;
}

function buildVendingPayload(guild, machine) {
  const items = Object.values(machine.items || {});

  const intro = `${machine.desc || '購入したい商品を下のメニューから選択してください。'}${machine.pointOnly ? '\n🪙 この自販機は、表示価格を支払うと設定されたポイントが付与されます。' : ''}`;
  const itemBlocks =
    items.length === 0
      ? '現在販売中の商品はありません。'
      : items
          .map(item => {
            const stockCount = item.stocks.length;
            const stockLabel =
              item.infinite && stockCount > 0
                ? '無限'
                : stockCount > 0
                  ? `${stockCount}個`
                  : '売り切れ';
            const priceLabel = `${item.price.toLocaleString('ja-JP')}円`;
            const rewardLabel = machine.pointOnly ? `\n付与ポイント: ${normalizePoints(item.rewardPoints)}pt` : '';
            const maxBuy = item.maxBuy || 1;
            return (
              `**${item.name}**\n` +
              `\`\`\`\n価格: ${priceLabel}${rewardLabel} | 在庫: ${stockLabel}\nオプション数: 0個  最大購入: ${maxBuy}個\n${productInfo(item)}\n\`\`\`` +
              (item.imageUrl ? `\n[🖼️ 商品画像を表示](${item.imageUrl})` : '')
            );
          })
          .join('\n');

  const embed = new EmbedBuilder()
    .setColor(0x2ECC71)
    .setTitle(machine.name || '自販機')
    .setDescription(`${intro}\n\n${itemBlocks}`.slice(0, 4096));
  if (machine.imageUrl) embed.setImage(machine.imageUrl);

  const availableItems = items.filter(isItemAvailable);
  if (availableItems.length === 0) {
    return { embeds: [embed], components: [] };
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId(`vending_select:${machine.id}`)
    .setPlaceholder('商品を選択してください')
    .addOptions(
      availableItems.slice(0, 25).map(item => ({
        label: `${item.name}（${item.price.toLocaleString('ja-JP')}円 / ${machine.pointOnly ? `${normalizePoints(item.rewardPoints)}pt付与` : '通常販売'}）`.slice(0, 100),
        description: `在庫: ${item.infinite ? '無限' : `${item.stocks.length}個`} | 最大購入: ${item.maxBuy || 1}個`.slice(0, 100),
        value: item.id,
      }))
    );

  return {
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(select)],
  };
}

async function refreshMachinePanels(guild, machine) {
  const payload = buildVendingPayload(guild, machine);
  const validPanels = [];

  for (const p of machine.panels || []) {
    try {
      const ch = await guild.channels.fetch(p.channelId);
      const msg = await ch.messages.fetch(p.messageId);
      await msg.edit(payload);
      validPanels.push(p);
    } catch {}
  }
  machine.panels = validPanels;
}

// ==========================================
// 7. チケット＆仲介用モーダル・パネル生成ヘルパー
// ==========================================
function buildTicketModal(categoryType, parentCategoryId = 'none') {
  if (categoryType === 'escrow') {
    const modal = new ModalBuilder()
      .setCustomId(`escrow_create_modal_${parentCategoryId}`)
      .setTitle('🤝 仲介（エスクロー）チケット作成');

    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('escrow_seller')
          .setLabel('売り手のユーザーID または ユーザー名')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('例: 123456789012345678（右クリック→ユーザーIDをコピー）')
          .setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('escrow_item')
          .setLabel('取引するゲーム名・アカウント内容')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('例: バウンティラッシュ 超フェス3体垢')
          .setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('escrow_price')
          .setLabel('取引金額・支払い方法')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('例: 5,000円 / PayPay送金')
          .setRequired(true)
      )
    );
    return modal;
  }

  const labels = {
    buy: ['🛒 販売・商品購入チケット', '希望する商品名・個数', '希望する支払い方法（PayPayなど）'],
    sell: ['💰 買取査定チケット', '売却したいゲーム名・アカウント内容', '希望買取金額・支払い受取方法'],
    ask: ['❓ お問い合わせチケット', 'お問い合わせの件名', '詳しい質問内容'],
  };
  const [title, q1, q2] = labels[categoryType] || labels.ask;

  const modal = new ModalBuilder()
    .setCustomId(`ticket_modal_${categoryType}_${parentCategoryId}`)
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

  return modal;
}

function getEscrowCredentials(escrow) {
  if (Array.isArray(escrow.credentials) && escrow.credentials.length > 0) {
    return escrow.credentials
      .map((credential, slotIndex) => credential ? { ...credential, slotIndex } : null)
      .filter(Boolean)
      .slice(0, 3);
  }
  if (escrow.email || escrow.password) {
    return [{ slotIndex: 0, label: 'メインアカウント', email: escrow.email || '', password: escrow.password || '' }];
  }
  return [];
}

function buildEscrowStatusEmbed(escrow) {
  const stepDescriptions = {
    1: '① 買い手がチケットを作成しました。\n👉 **仲介オーナー（スタッフ）** は下の「🙋 仲介を受け取る」ボタンを押してください。',
    2: '② オーナーが仲介を受け取りました！\n👉 **買い手** は「🔗 オーナーへ支払いURLを送る」から先に支払ってください。\n👉 オーナーが着金確認するまで、アカウント情報は提出されません。',
    3: '③ オーナーが代金を預かっている状態です！\n👉 **売り手** はアカウント1〜3のボタンから、項目名・メールアドレス・パスワード・動画を提出してください。',
    4: '④ 売り手の情報確認が完了しました！\n👉 **オーナー** は「📦 買い手へアカウント情報を引き渡す」を押してください。',
    5: '⑤ 買い手へDMで情報を引き渡しました！\n👉 **買い手・売り手** はDMでアカウント譲渡の作業をしてください。\n👉 ログイン・情報変更後、買い手が「🔑 ログイン確認済み」を押してください。\n👉 その後、オーナーが売り手へ支払います。',
    6: '⑥ 仲介取引完了！\n👉 買い手・売り手は必要に応じて実績レビューを投稿してください。',
    7: '⚠️ 期限切れのため、この仲介は自動キャンセルされました。\n👉 支払い済みの場合は、オーナー・スタッフへ返金対応を確認してください。',
  };

  const stepTitles = {
    1: 'STEP 1 / 6：オーナー受付待ち',
    2: 'STEP 2 / 6：買い手 → オーナーへお支払い待ち',
    3: 'STEP 3 / 6：売り手の情報＆動画提出待ち',
    4: 'STEP 4 / 6：売り手情報確認済み・引き渡し待ち',
    5: 'STEP 5 / 6：買い手ログイン確認待ち',
    6: 'STEP 6 / 6：売り手への支払い完了',
    7: '取引キャンセル：期限切れ',
  };

  const videoCount = Array.isArray(escrow.videoUrls) ? escrow.videoUrls.length : 0;
  const credentialCount = getEscrowCredentials(escrow).length;

  return new EmbedBuilder()
    .setColor(escrow.step === 7 ? 0xE74C3C : escrow.step >= 6 ? 0x2ECC71 : 0xF1C40F)
    .setTitle(`🤝 仲介チケット — ${stepTitles[escrow.step]}`)
    .setDescription(stepDescriptions[escrow.step])
    .addFields(
      { name: '🛒 買い手', value: `<@${escrow.buyerId}>`, inline: true },
      { name: '🏷️ 売り手', value: escrow.sellerId ? `<@${escrow.sellerId}>` : `${escrow.sellerRaw}（未特定）`, inline: true },
      { name: '👑 担当オーナー', value: escrow.ownerId ? `<@${escrow.ownerId}>` : '未割当', inline: true },
      { name: '📦 取引内容', value: escrow.itemName, inline: true },
      { name: '💰 金額・支払方法', value: escrow.priceInfo, inline: true },
      { name: '🔗 支払いURL', value: escrow.paymentUrl ? '✅ 買い手から送信済み（オーナー確認待ち）' : '⬜ 未送信', inline: true },
      {
        name: '📋 提出状況',
        value: `アカウント情報: **${credentialCount}/3件** ${credentialCount > 0 ? '✅' : '⬜'} / 提出動画: **${videoCount}本**`,
        inline: false,
      }
    )
    .setFooter({ text: '安全のため、オーナーの指示に従って順番に進行してください' });
}

function buildEscrowNoticeEmbed(title, description, color = 0x3498DB) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: '仲介Bot案内' });
}

function buildEscrowButtons(guildId, channelId, escrow) {
  const row1 = new ActionRowBuilder();

  if (escrow.step === 1) {
    row1.addComponents(
      new ButtonBuilder()
        .setCustomId(`escrow_claim:${channelId}`)
        .setLabel('🙋 仲介を受け取る（オーナー用）')
        .setStyle(ButtonStyle.Primary)
    );
  } else if (escrow.step === 2) {
    row1.addComponents(
      new ButtonBuilder()
        .setCustomId(`escrow_submit_payment:${channelId}`)
        .setLabel('🔗 オーナーへ支払いURLを送る（買い手用）')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`escrow_confirm_paid:${channelId}`)
        .setLabel('💴 オーナーへの入金確認（オーナー用）')
        .setStyle(ButtonStyle.Success),
    );
  } else if (escrow.step === 3) {
    row1.addComponents(
      new ButtonBuilder()
        .setCustomId(`escrow_submit_cred:${channelId}:0`)
        .setLabel('🔐 アカウント1を登録')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`escrow_submit_cred:${channelId}:1`)
        .setLabel('🔐 アカウント2を登録')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`escrow_submit_cred:${channelId}:2`)
        .setLabel('🔐 アカウント3を登録')
        .setStyle(ButtonStyle.Success),
    );
  } else if (escrow.step === 4) {
    row1.addComponents(
      new ButtonBuilder()
        .setCustomId(`escrow_deliver:${channelId}`)
        .setLabel('📦 買い手へアカウント情報を引き渡す（オーナー用）')
        .setStyle(ButtonStyle.Success)
    );
  } else if (escrow.step === 5) {
    row1.addComponents(
      new ButtonBuilder()
        .setCustomId(`escrow_buyer_confirm:${channelId}`)
        .setLabel('🔑 ログイン確認済み（買い手用）')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`escrow_release:${channelId}`)
        .setLabel('💸 売り手への支払い完了（オーナー用）')
        .setStyle(ButtonStyle.Primary),
    );
  } else if (escrow.step === 6) {
    row1.addComponents(
      new ButtonBuilder()
        .setCustomId(`open_review_modal:${guildId}:${escrow.buyerId}:${safeEncodeProductForCustomId(escrow.itemName)}:escrow:${channelId}`)
        .setLabel('✍️ 実績レビューを記入する（買い手用）')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`ticket_complete_role_${escrow.buyerId}`)
        .setLabel('👑 購入者ロール付与')
        .setStyle(ButtonStyle.Primary)
    );
  }

  row1.addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_close_btn')
      .setLabel('🗑️ チケットを削除')
      .setStyle(ButtonStyle.Danger)
  );

  return [row1];
}

async function refreshEscrowPanels(guild) {
  const data = getGuildData(guild.id);
  for (const [channelId, escrow] of Object.entries(data.escrows || {})) {
    if (!escrow || escrow.step >= 7) continue;
    scheduleEscrowTimeout(guild, channelId, escrow);
    try {
      const channel = await guild.channels.fetch(channelId);
      if (!channel?.isTextBased() || !escrow.panelMessageId) continue;
      const panel = await channel.messages.fetch(escrow.panelMessageId);
      await panel.edit({
        embeds: [buildEscrowStatusEmbed(escrow)],
        components: buildEscrowButtons(guild.id, channelId, escrow),
      });
    } catch {}
  }
}

// ==========================================
// 8. Bot本体＆スラッシュコマンド定義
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
  console.log(`ログイン: ${c.user.tag} | AIレビュー生成: ${GEMINI_API_KEY ? '有効' : '未設定（定型文モード）'}`);
  await loadAllGuildData(c);

  // 再起動後も未レビュー注文のリマインドと12時間記録を再予約
  for (const guild of c.guilds.cache.values()) {
    const data = getGuildData(guild.id);
    for (const order of Object.values(data.orders || {})) {
      if (order.state === ORDER_STATES.DELIVERED && order.reviewRequired && !order.reviewSubmittedAt) {
        if (!order.reviewReminderSentAt || Number(order.reviewReminderCount) < 2) scheduleReviewReminder(guild, order);
        scheduleNoReviewDeliveryRecord(guild, order);
      }
    }
    await refreshEscrowPanels(guild);
  }

// 実績カウンターを復元する。既存の数値を下げず、チャンネル名の数値も取り込む。
for (const guild of c.guilds.cache.values()) {
  const data = getGuildData(guild.id);

  const targets = [
    ['manual', data.config.achievementChannelId],
    ['vending', data.config.vendingAchievementChannelId],
  ];

  // 先に /初期設定 で対象チャンネルを設定してください
  if (!targets.some(([, channelId]) => channelId)) continue;

  try {
    for (const [kind, channelId] of targets) {
      if (!channelId) continue;

      const channel = await guild.channels.fetch(channelId);
      if (!channel) {
        throw new Error(`チャンネルが見つかりません: ${channelId}`);
      }

      const channelCountMatch = channel.name.match(/-(\d+)$/);
      const channelCount = channelCountMatch ? Number(channelCountMatch[1]) : ACHIEVEMENT_COUNTER_BASE;
      data.counts[kind] = Math.max(
        ACHIEVEMENT_COUNTER_BASE,
        Number(data.counts[kind]) || ACHIEVEMENT_COUNTER_BASE,
        Number.isFinite(channelCount) ? channelCount : ACHIEVEMENT_COUNTER_BASE,
      );
      const newName = formatCounterChannelName(channel.name, data.counts[kind]);

      if (channel.name !== newName) {
        await channel.setName(newName, '実績カウンターの値を復元');
      }
    }

    data.counter6000Migrated = true;
    await saveGuildData(guild);
  } catch (error) {
    console.error(`[実績カウンター復元失敗] ${guild.name}:`, error);
  }
}
  const commands = [
    new SlashCommandBuilder()
      .setName('実績')
      .setDescription('販売または仲介実績を今すぐ1回表示します（AIレビュー生成対応）'),
    new SlashCommandBuilder()
      .setName('実績自動')
      .setDescription('24時間以内（深夜1時〜朝9時を除く）にランダムで48回自動送信します'),
    new SlashCommandBuilder()
      .setName('実績指定')
      .setDescription('指定した商品または仲介で実績を現在のチャットへ投稿します')
      .addStringOption(o => o.setName('商品').setDescription('商品または仲介を選択').setRequired(true).setAutocomplete(true)),
    new SlashCommandBuilder()
      .setName('実績停止')
      .setDescription('予約中の自動送信をすべて停止します'),
    new SlashCommandBuilder()
      .setName('実績記入')
      .setDescription('購入者本人がフォームから実績レビュー・スクショを投稿します'),
    new SlashCommandBuilder()
      .setName('初期設定')
      .setDescription('スタッフロール・ログ保存先・実績投稿先・購入者ロールなどを設定します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addRoleOption(o => o.setName('スタッフロール').setDescription('チケット・仲介対応を行う運営/オーナーロール').setRequired(false))
      .addChannelOption(o => o.setName('ログチャンネル').setDescription('チケット履歴や売上通知を送るチャンネル').addChannelTypes(ChannelType.GuildText).setRequired(false))
      .addChannelOption(o => o.setName('実績チャンネル').setDescription('手動実績レビューを投稿するチャンネル（カウンター対応）').addChannelTypes(ChannelType.GuildText).setRequired(false))
      .addChannelOption(o => o.setName('自販機実績チャンネル').setDescription('自販機納品時の実績・カウンター更新先チャンネル').addChannelTypes(ChannelType.GuildText).setRequired(false))
      .addRoleOption(o => o.setName('購入者ロール').setDescription('購入完了時に自動付与するロール').setRequired(false))
      .addRoleOption(o => o.setName('認証ロール').setDescription('認証パネルで付与するロール').setRequired(false)),
    new SlashCommandBuilder()
      .setName('チケットパネル')
      .setDescription('販売・買取・仲介・お問い合わせのチケット作成パネルを設置します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o =>
        o
          .setName('種類')
          .setDescription('パネルの種類を選択（仲介・販売・買取・お問い合わせ・統合）')
          .setRequired(true)
          .addChoices(
            { name: '🤝 仲介（エスクロー）専用パネル', value: 'escrow' },
            { name: '🛒 販売（商品購入）専用パネル', value: 'buy' },
            { name: '💰 買取（アカウント売却）専用パネル', value: 'sell' },
            { name: '❓ お問い合わせ専用パネル', value: 'ask' },
            { name: '📩 すべて選べる統合パネル（仲介含む）', value: 'all' }
          )
      )
      .addChannelOption(o =>
        o
          .setName('作成先カテゴリ')
          .setDescription('チケットチャンネルを作成するカテゴリフォルダ（省略可）')
          .addChannelTypes(ChannelType.GuildCategory)
          .setRequired(false)
      )
      .addStringOption(o => o.setName('タイトル').setDescription('パネルのタイトル（省略時は自動設定）').setRequired(false))
      .addStringOption(o => o.setName('説明').setDescription('パネルの説明文（省略時は自動設定）').setRequired(false)),
    new SlashCommandBuilder()
      .setName('自販機作成')
      .setDescription('新しい自動販売機を作成します（何個でも作成可能）')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o => o.setName('自販機名').setDescription('例: 自販機 / サブスク自販機').setRequired(true))
      .addStringOption(o => o.setName('説明').setDescription('パネルに表示する説明文（省略可）').setRequired(false)),
    new SlashCommandBuilder()
      .setName('ポイント自販機作成')
      .setDescription('ポイントで購入する専用自販機を新規作成します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o => o.setName('自販機名').setDescription('ポイント販売自販機の名前').setRequired(true))
      .addStringOption(o => o.setName('説明').setDescription('パネルに表示する説明文（省略可）').setRequired(false)),
    new SlashCommandBuilder()
      .setName('ポイント付与')
      .setDescription('指定ユーザーへポイントを付与します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addUserOption(o => o.setName('ユーザー').setDescription('対象ユーザー').setRequired(true))
      .addIntegerOption(o => o.setName('ポイント').setDescription('付与するポイント数').setMinValue(1).setRequired(true))
      .addStringOption(o => o.setName('理由').setDescription('付与理由（省略可）').setRequired(false)),
    new SlashCommandBuilder()
      .setName('ポイント確認')
      .setDescription('自分の現在ポイントを確認します'),
    new SlashCommandBuilder()
      .setName('自販機画像設定')
      .setDescription('自販機パネルに表示する画像を設定します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o => o.setName('自販機').setDescription('画像を設定する自販機').setRequired(true).setAutocomplete(true))
      .addAttachmentOption(o => o.setName('画像').setDescription('Discordへアップロードした画像').setRequired(false))
      .addStringOption(o => o.setName('画像url').setDescription('HTTPS形式の画像URL（削除する場合は空欄）').setRequired(false)),
    new SlashCommandBuilder()
      .setName('商品画像設定')
      .setDescription('商品ごとの画像を設定します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o => o.setName('自販機').setDescription('対象の自販機').setRequired(true).setAutocomplete(true))
      .addStringOption(o => o.setName('商品名').setDescription('対象商品の名前を入力').setRequired(true).setAutocomplete(true))
      .addAttachmentOption(o => o.setName('画像').setDescription('Discordへアップロードした画像').setRequired(false))
      .addStringOption(o => o.setName('画像url').setDescription('HTTPS形式の画像URL').setRequired(false)),
    new SlashCommandBuilder()
      .setName('自販機商品追加')
      .setDescription('指定した自販機に商品を登録・在庫を追加します（無限在庫対応）')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o =>
        o
          .setName('自販機')
          .setDescription('商品を追加する自販機を選択してください')
          .setRequired(true)
          .setAutocomplete(true)
      ),
    new SlashCommandBuilder()
      .setName('自販機設置')
      .setDescription('指定した自動販売機パネルをこのチャンネルに設置します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o =>
        o
          .setName('自販機')
          .setDescription('設置する自販機を選択してください')
          .setRequired(true)
          .setAutocomplete(true)
      ),
    new SlashCommandBuilder()
      .setName('自販機在庫確認')
      .setDescription('全自販機の商品・在庫一覧を確認、または商品・自販機を削除します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o =>
        o
          .setName('自販機')
          .setDescription('特定の自販機だけ確認・削除したい場合に選択')
          .setRequired(false)
          .setAutocomplete(true)
      )
      .addStringOption(o => o.setName('削除する商品').setDescription('商品名を入力すると候補が表示されます').setRequired(false).setAutocomplete(true))
      .addBooleanOption(o => o.setName('自販機ごと削除').setDescription('Trueにすると選択した自販機を丸ごと削除します').setRequired(false)),
    new SlashCommandBuilder()
      .setName('認証パネル')
      .setDescription('ワンクリック認証パネルを設置します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder()
      .setName('お知らせ')
      .setDescription('きれいな埋め込みメッセージ（ルール・料金表など）を作成します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder().setName('faq').setDescription('FAQを表示します'),
    new SlashCommandBuilder().setName('faq設定').setDescription('FAQを編集します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o=>o.setName('支払い').setDescription('支払い方法').setRequired(false)).addStringOption(o=>o.setName('納品').setDescription('納品方法').setRequired(false)).addStringOption(o=>o.setName('返金').setDescription('返金条件').setRequired(false)).addStringOption(o=>o.setName('期限').setDescription('利用期限').setRequired(false)).addStringOption(o=>o.setName('問い合わせ').setDescription('問い合わせ方法').setRequired(false)),
    new SlashCommandBuilder().setName('管理ダッシュボード').setDescription('管理者ダッシュボードを表示します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder().setName('商品情報設定').setDescription('商品説明などを設定します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o=>o.setName('自販機').setDescription('自販機ID').setRequired(true)).addStringOption(o=>o.setName('商品id').setDescription('商品ID').setRequired(true)).addStringOption(o=>o.setName('説明').setDescription('商品説明').setRequired(false)).addStringOption(o=>o.setName('利用方法').setDescription('利用方法').setRequired(false)).addStringOption(o=>o.setName('利用期限').setDescription('利用期限').setRequired(false)).addStringOption(o=>o.setName('注意事項').setDescription('注意事項').setRequired(false)).addStringOption(o=>o.setName('返金条件').setDescription('返金条件').setRequired(false)),
    new SlashCommandBuilder().setName('クーポン作成').setDescription('クーポンを作成します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator).addStringOption(o=>o.setName('コード').setDescription('クーポンコード').setRequired(true)).addStringOption(o=>o.setName('種類').setDescription('rate=割引率 / amount=割引額').setRequired(true)).addIntegerOption(o=>o.setName('値').setDescription('率または金額').setRequired(true)).addIntegerOption(o=>o.setName('回数').setDescription('全体使用回数').setRequired(true)).addIntegerOption(o=>o.setName('ユーザー回数').setDescription('ユーザーごとの回数').setRequired(true)).addStringOption(o=>o.setName('期限').setDescription('YYYY-MM-DD').setRequired(false)),
    new SlashCommandBuilder().setName('クーポン停止').setDescription('クーポンを停止します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator).addStringOption(o=>o.setName('コード').setRequired(true).setDescription('コード')),
    new SlashCommandBuilder().setName('クーポン確認').setDescription('クーポン一覧を確認します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder().setName('vip設定').setDescription('VIPロールと購入回数特典を設定します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator).addRoleOption(o=>o.setName('ロール').setRequired(true).setDescription('VIPロール')).addIntegerOption(o=>o.setName('回数').setRequired(true).setDescription('到達回数')).addIntegerOption(o=>o.setName('割引率').setRequired(false).setDescription('VIP割引率')),
    new SlashCommandBuilder().setName('紹介コード').setDescription('自分の紹介コードを表示します'),
    new SlashCommandBuilder().setName('紹介登録').setDescription('紹介コードを登録します').addStringOption(o=>o.setName('コード').setRequired(true).setDescription('紹介者のコード')),
    new SlashCommandBuilder().setName('紹介設定').setDescription('紹介特典を設定します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator).addIntegerOption(o=>o.setName('特典').setRequired(true).setDescription('紹介成立時の特典ポイント等')),
    new SlashCommandBuilder().setName('ブラックリスト追加').setDescription('購入等を制限します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator).addUserOption(o=>o.setName('ユーザー').setRequired(true).setDescription('対象')).addStringOption(o=>o.setName('理由').setRequired(true).setDescription('理由')),
    new SlashCommandBuilder().setName('ブラックリスト解除').setDescription('ブラックリストを解除します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator).addUserOption(o=>o.setName('ユーザー').setRequired(true).setDescription('対象')),
    new SlashCommandBuilder().setName('ブラックリスト確認').setDescription('ブラックリストを確認します').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder().setName('クーポン適用').setDescription('注文にクーポンを適用します').addStringOption(o=>o.setName('注文番号').setRequired(true).setDescription('注文番号')).addStringOption(o=>o.setName('コード').setRequired(true).setDescription('クーポンコード')),
    new SlashCommandBuilder()
      .setName('注文履歴')
      .setDescription('自分の注文履歴を確認します（管理者は全注文を確認できます）')
      .addUserOption(o => o.setName('ユーザー').setDescription('管理者のみ指定可能').setRequired(false)),
    new SlashCommandBuilder()
      .setName('売上')
      .setDescription('管理者向けの売上集計を表示します')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
      .addStringOption(o => o.setName('期間').setDescription('集計期間').setRequired(true).addChoices({name:'今日',value:'today'},{name:'今月',value:'month'},{name:'商品別',value:'product'},{name:'CSV',value:'csv'})),
  ];

  try {
    await c.application.commands.set(commands);
    console.log('全13個のスラッシュコマンドを登録しました');
  } catch (err) {
    console.error('コマンド登録エラー:', err);
  }
});

// ==========================================
// 9. インタラクション処理
// ==========================================
client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isAutocomplete()) {
    if (!interaction.guild) return;
    const data = getGuildData(interaction.guild.id);
    const focusedOption = interaction.options.getFocused(true);
    const focused = String(focusedOption.value || '').toLowerCase();
    if (interaction.commandName === '実績指定' && focusedOption.name === '商品') {
      const escrowChoice = { name: '🤝 仲介', value: '仲介' };
      const choices = [escrowChoice, ...PRODUCTS
        .filter(product => product.name.toLowerCase().includes(focused))
        .slice(0, 25)
        .map(product => ({ name: product.name.slice(0, 100), value: product.name }))]
        .filter(choice => choice.name.toLowerCase().includes(focused) || choice.value.toLowerCase().includes(focused))
        .slice(0, 25);
      await interaction.respond(choices);
      return;
    }
    const machineCommands = ['自販機商品追加', '自販機設置', '自販機在庫確認', '商品画像設定'];
    if (focusedOption.name === '自販機' || machineCommands.includes(interaction.commandName) && focusedOption.name === '自販機') {
      const choices = Object.values(data.machines).filter(m => m.name.toLowerCase().includes(focused)).slice(0, 25).map(m => ({ name: `${m.name}（商品数: ${Object.keys(m.items || {}).length}件）`, value: m.id }));
      await interaction.respond(choices); return;
    }
    if (focusedOption.name === '商品名' || focusedOption.name === '削除する商品') {
      const machineId = interaction.options.getString('自販機');
      const machines = machineId && data.machines[machineId] ? [data.machines[machineId]] : Object.values(data.machines);
      const choices = machines.flatMap(m => Object.values(m.items || {}).map(item => ({ name: `${item.name}（${m.name} / 在庫: ${item.infinite ? '無限' : item.stocks.length}）`.slice(0, 100), value: item.name }))).filter(c => c.name.toLowerCase().includes(focused)).slice(0, 25);
      await interaction.respond(choices); return;
    }
    await interaction.respond([]);
    return;
  }

  if (interaction.isChatInputCommand()) {
    const guild = interaction.guild;
    if (!guild) return;
    const data = getGuildData(guild.id);
    const cmd = interaction.commandName;

    if (cmd === '実績') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const useEscrowAchievement = Math.random() < 0.2;
      await sendAchievement(
        interaction.channel,
        interaction.user,
        useEscrowAchievement ? { achievementType: 'escrow', randomBuyer: true, randomImage: true } : null,
        'manual'
      );
      await interaction.deleteReply();
      return;
    }

    if (cmd === '実績指定') {
      if (!isStaffMember(interaction, data)) {
        await interaction.reply({ content: '❌ /実績指定はスタッフ・管理者専用です。', flags: MessageFlags.Ephemeral });
        return;
      }
      const productName = interaction.options.getString('商品', true);
      if (productName === '仲介') {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        await sendAchievement(interaction.channel, interaction.user, {
          achievementType: 'escrow',
          randomBuyer: true,
          randomImage: true,
        }, 'manual');
        await interaction.deleteReply();
        return;
      }
      const product = PRODUCTS.find(item => item.name === productName);
      if (!product) {
        await interaction.reply({ content: '❌ /実績に対応している商品を候補から選択してください。', flags: MessageFlags.Ephemeral });
        return;
      }
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      await sendAchievement(interaction.channel, interaction.user, {
        productName: product.name,
        reviewText: await generateDynamicReview(product.name, product.reviews),
        rating: pick([5, 5, 5, 5, 4]),
        randomBuyer: true,
        randomImage: true,
      }, 'manual');
      await interaction.deleteReply();
      return;
    }

    if (cmd === '実績自動') {
      clearAllTimers();
      const delays = generateActiveDelays(48);
      for (const delay of delays) {
        const timer = setTimeout(async () => {
          try {
            await sendAchievement(interaction.channel, interaction.user, null, 'manual');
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
        content: `✅ **24時間以内（深夜1時〜朝9時を除く）にランダムで${delays.length}回** の自動送信を開始しました！（1回目は約${firstMin}分後 / AIレビュー生成: ${GEMINI_API_KEY ? 'ON' : 'OFF'}）`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (cmd === '実績停止') {
      const remaining = scheduledTimers.length;
      clearAllTimers();
      await interaction.reply({
        content: remaining > 0 ? `🛑 残り **${remaining}回** の自動送信を停止しました。` : '予約中の自動送信はありません。',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (cmd === '実績記入') {
      await interaction.showModal(buildReviewModal(guild.id));
      return;
    }

    if (cmd === '注文履歴') {
      const requestedUser = interaction.options.getUser('ユーザー');
      if (requestedUser && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: '❌ 他ユーザーの注文履歴は管理者のみ確認できます。', flags: MessageFlags.Ephemeral }); return;
      }
      const buyerId = requestedUser?.id || interaction.user.id;
      const orders = Object.values(data.orders).filter(o => o.buyerId === buyerId).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 15);
      await interaction.reply({ embeds: [new EmbedBuilder().setColor(0x3498DB).setTitle(`🧾 ${requestedUser ? requestedUser.tag : 'あなた'}の注文履歴`).setDescription(orders.length ? orders.map(o => `**${o.id}** | ${o.productName} | ${Number(o.amount).toLocaleString('ja-JP')}円 | **${o.state}**`).join('\n') : '注文履歴はありません。')], flags: MessageFlags.Ephemeral });
      return;
    }

    if (cmd === 'ポイント確認') {
      const user = getUserData(data, interaction.user.id);
      await saveGuildData(guild);
      await interaction.reply({ content: `🪙 <@${interaction.user.id}> さんの現在ポイント: **${normalizePoints(user.points)} pt**`, flags: MessageFlags.Ephemeral });
      return;
    }

    if (cmd === 'ポイント付与') {
      if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: '❌ 管理者専用です。', flags: MessageFlags.Ephemeral });
        return;
      }
      const target = interaction.options.getUser('ユーザー', true);
      const amount = normalizePoints(interaction.options.getInteger('ポイント', true));
      const reason = interaction.options.getString('理由')?.trim() || '管理者による付与';
      const user = getUserData(data, target.id);
      user.points += amount;
      user.pointsEarned += amount;
      await saveGuildData(guild);
      await sendLog(guild, `🪙 ポイント付与 | 対象: <@${target.id}> | ${amount} pt | 実行者: <@${interaction.user.id}> | 理由: ${reason}`);
      await interaction.reply({ content: `✅ <@${target.id}> に **${amount} pt** を付与しました。現在残高: **${user.points} pt**`, flags: MessageFlags.Ephemeral });
      return;
    }

    if (cmd === '売上') {
      if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) { await interaction.reply({content:'❌ 管理者専用です。', flags: MessageFlags.Ephemeral}); return; }
      const period = interaction.options.getString('期間');
      const now = new Date();
      const orders = Object.values(data.orders).filter(o => [ORDER_STATES.PAID, ORDER_STATES.DELIVERED].includes(o.state));
      const filtered = orders.filter(o => { const d=new Date(o.createdAt); return period==='today' ? d.toDateString()===now.toDateString() : period==='month' ? d.getFullYear()===now.getFullYear() && d.getMonth()===now.getMonth() : true; });
      const byProduct = new Map(); filtered.forEach(o => byProduct.set(o.productName, (byProduct.get(o.productName)||0)+Number(o.amount)));
      if (period === 'csv') { const csv=['注文番号,購入者,商品,金額,状態,購入日時',...Object.values(data.orders).map(o=>[o.id,o.buyerId,`"${String(o.productName).replaceAll('\"','\"\"')}"`,o.amount,o.state,o.createdAt].join(','))].join('\n'); await interaction.reply({content:'📄 売上CSVを出力しました。',files:[new AttachmentBuilder(Buffer.from('\ufeff'+csv,'utf8'),{name:`sales-${Date.now()}.csv`})],flags:MessageFlags.Ephemeral}); return; }
      await interaction.reply({ embeds: [new EmbedBuilder().setColor(0x2ECC71).setTitle(`📊 売上集計（${period}）`).addFields({name:'注文数',value:String(filtered.length),inline:true},{name:'売上合計',value:`${filtered.reduce((s,o)=>s+Number(o.amount),0).toLocaleString('ja-JP')}円`,inline:true},{name:'商品別売上',value:[...byProduct].map(([k,v])=>`${k}: ${v.toLocaleString('ja-JP')}円`).join('\n')||'なし'},{name:'キャンセル数',value:String(Object.values(data.orders).filter(o=>o.state===ORDER_STATES.CANCELLED).length),inline:true},{name:'返金数',value:String(Object.values(data.orders).filter(o=>o.state===ORDER_STATES.REFUNDED).length),inline:true},{name:'納品済み件数',value:String(filtered.filter(o=>o.state===ORDER_STATES.DELIVERED).length),inline:true})], flags: MessageFlags.Ephemeral });
      return;
    }

    if (cmd === 'faq') { await interaction.reply({ embeds: [buildFaqEmbed(data)] }); return; }
    if (cmd === 'faq設定') { if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) { await interaction.reply({content:'❌ 管理者専用です。',flags:MessageFlags.Ephemeral}); return; } const f=data.config.faq; f.payment=interaction.options.getString('支払い')||f.payment; f.delivery=interaction.options.getString('納品')||f.delivery; f.refund=interaction.options.getString('返金')||f.refund; f.expiry=interaction.options.getString('期限')||f.expiry; f.contact=interaction.options.getString('問い合わせ')||f.contact; await saveGuildData(guild); await interaction.reply({content:'✅ FAQを保存しました。',flags:MessageFlags.Ephemeral}); return; }
    if (cmd === '管理ダッシュボード') { await interaction.reply({embeds:[dashboardEmbed(guild,data)],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dashboard_refresh').setLabel('🔄 更新').setStyle(ButtonStyle.Primary))],flags:MessageFlags.Ephemeral}); return; }
    if (cmd === '商品情報設定') { const machine=data.machines[interaction.options.getString('自販機')]; const item=machine?.items?.[interaction.options.getString('商品id')]; if(!item){await interaction.reply({content:'❌ 自販機または商品名が見つかりません。',flags:MessageFlags.Ephemeral});return;} item.description=interaction.options.getString('説明')||item.description||''; item.usage=interaction.options.getString('利用方法')||item.usage||''; item.expiry=interaction.options.getString('利用期限')||item.expiry||''; item.notice=interaction.options.getString('注意事項')||item.notice||''; item.refundCondition=interaction.options.getString('返金条件')||item.refundCondition||''; await saveGuildData(guild); await refreshMachinePanels(guild,machine); await interaction.reply({content:`✅ ${item.name} の商品情報を保存しました。`,flags:MessageFlags.Ephemeral}); return; }
    if (cmd === 'クーポン作成') { const code=interaction.options.getString('コード').trim().toUpperCase(); data.coupons[code]={code,type:interaction.options.getString('種類')==='rate'?'rate':'amount',value:Math.max(0,interaction.options.getInteger('値')),maxUses:Math.max(1,interaction.options.getInteger('回数')),perUserLimit:Math.max(1,interaction.options.getInteger('ユーザー回数')),expiresAt:interaction.options.getString('期限')?new Date(interaction.options.getString('期限')).toISOString():null,usedCount:0,enabled:true,createdBy:interaction.user.id}; await saveGuildData(guild); await interaction.reply({content:`✅ クーポン **${code}** を作成しました。`,flags:MessageFlags.Ephemeral}); return; }
    if (cmd === 'クーポン停止') { const code=interaction.options.getString('コード').toUpperCase(); if(!data.coupons[code]){await interaction.reply({content:'❌ クーポンがありません。',flags:MessageFlags.Ephemeral});return;} data.coupons[code].enabled=false; await saveGuildData(guild); await interaction.reply({content:`✅ ${code} を停止しました。`,flags:MessageFlags.Ephemeral}); return; }
    if (cmd === 'クーポン確認') { const text=Object.values(data.coupons).map(c=>`${c.code}: ${c.enabled?'有効':'停止'} / ${c.type==='rate'?c.value+'%':c.value+'円'} / ${c.usedCount}/${c.maxUses}`).join('\n')||'なし'; await interaction.reply({content:text,flags:MessageFlags.Ephemeral}); return; }
    if (cmd === 'vip設定') { data.config.vipRoleId=interaction.options.getRole('ロール').id; data.config.vipThreshold=interaction.options.getInteger('回数'); data.config.vipDiscountRate=interaction.options.getInteger('割引率')||0; await saveGuildData(guild); await interaction.reply({content:'✅ VIP設定を保存しました。',flags:MessageFlags.Ephemeral}); return; }
    if (cmd === '紹介コード') { const u=getUserData(data,interaction.user.id); await saveGuildData(guild); await interaction.reply({content:`あなたの紹介コード: **${u.referralCode}**\n紹介成立数: ${u.referrals.length}`,flags:MessageFlags.Ephemeral}); return; }
    if (cmd === '紹介登録') { const code=interaction.options.getString('コード').toUpperCase(); const me=getUserData(data,interaction.user.id); const ref=Object.values(data.users).find(u=>u.referralCode===code); if(!ref||ref.referralCode===me.referralCode||me.referredBy){await interaction.reply({content:'❌ 無効、または登録済みの紹介コードです。',flags:MessageFlags.Ephemeral});return;} me.referredBy=ref.referralCode; ref.referrals.push(interaction.user.id); await saveGuildData(guild); await interaction.reply({content:'✅ 紹介コードを登録しました。',flags:MessageFlags.Ephemeral}); return; }
    if (cmd === '紹介設定') { data.config.referralReward=interaction.options.getInteger('特典'); await saveGuildData(guild); await interaction.reply({content:'✅ 紹介特典の設定を保存しました。',flags:MessageFlags.Ephemeral}); return; }
    if (cmd === 'ブラックリスト追加') { const u=interaction.options.getUser('ユーザー'); data.blacklist[u.id]={userId:u.id,reason:interaction.options.getString('理由'),addedBy:interaction.user.id,addedAt:new Date().toISOString()}; await saveGuildData(guild); await sendLog(guild,`🚫 ブラックリスト追加: <@${u.id}> / ${data.blacklist[u.id].reason}`); await interaction.reply({content:`✅ <@${u.id}> を制限しました。`,flags:MessageFlags.Ephemeral}); return; }
    if (cmd === 'ブラックリスト解除') { const u=interaction.options.getUser('ユーザー'); delete data.blacklist[u.id]; await saveGuildData(guild); await interaction.reply({content:`✅ <@${u.id}> の制限を解除しました。`,flags:MessageFlags.Ephemeral}); return; }
    if (cmd === 'ブラックリスト確認') { const text=Object.values(data.blacklist).map(b=>`<@${b.userId}>: ${b.reason} / <t:${Math.floor(new Date(b.addedAt).getTime()/1000)}:f>`).join('\n')||'なし'; await interaction.reply({content:text,flags:MessageFlags.Ephemeral}); return; }

    if (cmd === 'クーポン適用') {
      const order = data.orders[interaction.options.getString('注文番号')];
      if (!order) {
        await interaction.reply({ content: '❌ 対象注文が見つかりません。', flags: MessageFlags.Ephemeral });
        return;
      }
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const result = await applyOrderCoupon(guild, order, interaction.user.id, interaction.options.getString('コード'));
      if (!result.ok) {
        await interaction.editReply({ content: result.error });
        return;
      }
      if (order.channelId) {
        try {
          const orderChannel = await guild.channels.fetch(order.channelId);
          if (orderChannel?.isTextBased()) {
            if (Number(order.amount) === 0) {
              await orderChannel.send({
                content: result.freeDelivered
                  ? `🎁 <@${order.buyerId}> クーポン **${result.code}** で **0円** になりました！商品を先にお届けしました。\n📦 まず商品をお試しいただき、その後「✍️ 実績レビューを記入する」から感想をご投稿ください。`
                  : `🎁 <@${order.buyerId}> クーポン **${result.code}** で **0円** になりましたが、自動納品に失敗しました。スタッフにお問い合わせください。`,
                embeds: [buildOrderEmbed(order)],
                components: buildOrderComponents(order),
              });
            } else {
              await orderChannel.send({
                content: `🎟️ <@${order.buyerId}> クーポン **${result.code}** が適用されました！（${result.beforeAmount.toLocaleString('ja-JP')}円 → **${order.amount.toLocaleString('ja-JP')}円**）`,
                embeds: [buildOrderEmbed(order)],
                components: [
                  buildOrderBuyerRow(order),
                  ...buildOrderComponents(order),
                  new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('ticket_close_btn').setLabel('🗑️ チケットを削除').setStyle(ButtonStyle.Danger)
                  ),
                ],
              });
            }
          }
        } catch {}
      }
      await interaction.editReply({
        content: Number(order.amount) === 0
          ? `✅ クーポン **${result.code}** を適用しました！（割引: ${result.discount.toLocaleString('ja-JP')}円 / 支払額: **0円**）${result.freeDelivered ? '\n📦 商品を先に納品しました。お試し後に実績レビューをご投稿ください。' : '\n⚠️ 自動納品に失敗したため、スタッフにお問い合わせください。'}`
          : `✅ クーポン **${result.code}** を適用しました！割引: ${result.discount.toLocaleString('ja-JP')}円 / 支払額: **${order.amount.toLocaleString('ja-JP')}円**`,
      });
      return;
    }

    if (cmd === '初期設定') {
      const staff = interaction.options.getRole('スタッフロール');
      const logCh = interaction.options.getChannel('ログチャンネル');
      const achCh = interaction.options.getChannel('実績チャンネル');
      const vendAchCh = interaction.options.getChannel('自販機実績チャンネル');
      const buyer = interaction.options.getRole('購入者ロール');
      const verify = interaction.options.getRole('認証ロール');

      if (staff) data.config.staffRoleId = staff.id;
      if (logCh) data.config.logChannelId = logCh.id;
      if (achCh) data.config.achievementChannelId = achCh.id;
      if (vendAchCh) data.config.vendingAchievementChannelId = vendAchCh.id;
      if (buyer) data.config.buyerRoleId = buyer.id;
      if (verify) data.config.verifyRoleId = verify.id;

      await saveGuildData(guild);

      const embed = new EmbedBuilder()
        .setColor(0x3498DB)
        .setTitle('⚙️ サーバー設定を保存しました')
        .addFields(
          { name: 'スタッフ/仲介ロール', value: data.config.staffRoleId ? `<@&${data.config.staffRoleId}>` : '未設定', inline: true },
          { name: 'ログチャンネル', value: data.config.logChannelId ? `<#${data.config.logChannelId}>` : '未設定', inline: true },
          { name: '実績チャンネル（手動）', value: data.config.achievementChannelId ? `<#${data.config.achievementChannelId}>` : '未設定', inline: true },
          { name: '自販機実績チャンネル', value: data.config.vendingAchievementChannelId ? `<#${data.config.vendingAchievementChannelId}>` : '未設定', inline: true },
          { name: '購入者ロール', value: data.config.buyerRoleId ? `<@&${data.config.buyerRoleId}>` : '未設定', inline: true },
          { name: '認証ロール', value: data.config.verifyRoleId ? `<@&${data.config.verifyRoleId}>` : '未設定', inline: true },
        );
      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      return;
    }

    if (cmd === 'チケットパネル') {
      const kind = interaction.options.getString('種類');
      const categoryCh = interaction.options.getChannel('作成先カテゴリ');
      const catId = categoryCh ? categoryCh.id : 'none';

      const presets = {
        escrow: {
          title: '🤝 仲介（エスクロー）取引窓口',
          desc:
            '個人間でのアカウント売買を安全に行うための仲介チケットです。\n' +
            '**【取引の流れ】**\n' +
            '① 買い手がチケットを作成 → ② オーナーが受付\n' +
            '③ 売り手がオーナーへメアド・パス・ログアウト動画・削除動画を提出\n' +
            '④ Botが内容を確認 → ⑤ 買い手から売り手へ送金 → ⑥ オーナーから引き渡し',
          color: 0xE67E22,
          btnLabel: '🤝 仲介チケットを作成（買い手用）',
          btnStyle: ButtonStyle.Primary,
        },
        buy: {
          title: '🛒 商品購入・代行依頼窓口',
          desc: '商品の購入・課金代行をご希望の方は、下のボタンを押して専用チケットを作成してください。\nスタッフとあなただけの専用チャンネルが作成されます。',
          color: 0x2ECC71,
          btnLabel: '🛒 購入チケットを作成',
          btnStyle: ButtonStyle.Success,
        },
        sell: {
          title: '💰 アカウント買取査定窓口',
          desc: 'ゲームアカウントの売却・買取査定をご希望の方は、下のボタンを押して専用チケットを作成してください。\n査定から入金まで迅速に対応いたします。',
          color: 0xF1C40F,
          btnLabel: '💰 買取チケットを作成',
          btnStyle: ButtonStyle.Primary,
        },
        ask: {
          title: '❓ お問い合わせ・質問窓口',
          desc: '在庫の確認や取引に関するご不明点がある方は、下のボタンを押してお気軽にお問い合わせください。',
          color: 0x5865F2,
          btnLabel: '❓ お問い合わせチケットを作成',
          btnStyle: ButtonStyle.Secondary,
        },
        all: {
          title: '🎫 仲介・購入・買取・お問い合わせ窓口',
          desc: 'ご希望の用件を下のメニューから選択してください。\n専用チャンネルが作成されます。',
          color: 0x5865F2,
        },
      };

      const preset = presets[kind];
      const title = interaction.options.getString('タイトル') || preset.title;
      const desc = interaction.options.getString('説明') || preset.desc;

      const embed = new EmbedBuilder()
        .setColor(preset.color)
        .setTitle(title)
        .setDescription(desc)
        .setFooter({ text: `${guild.name} サポート・仲介窓口` });

      let row;
      if (kind === 'all') {
        const select = new StringSelectMenuBuilder()
          .setCustomId(`ticket_create_select_${catId}`)
          .setPlaceholder('📩 用件を選択してチケットを作成')
          .addOptions(
            { label: '🤝 仲介（エスクロー）を依頼したい', description: '個人間アカウント売買の安全仲介はこちら', value: 'escrow' },
            { label: '🛒 商品を購入したい（販売）', description: '代行・アカウント等の購入依頼はこちら', value: 'buy' },
            { label: '💰 アカウントを売りたい（買取）', description: 'ゲーム垢の買取査定・売却相談はこちら', value: 'sell' },
            { label: '❓ 質問・その他のお問い合わせ', description: '在庫確認や不明点の相談はこちら', value: 'ask' },
          );
        row = new ActionRowBuilder().addComponents(select);
      } else {
        const btn = new ButtonBuilder()
          .setCustomId(`ticket_open_btn_${kind}_${catId}`)
          .setLabel(preset.btnLabel)
          .setStyle(preset.btnStyle);
        row = new ActionRowBuilder().addComponents(btn);
      }

      await interaction.channel.send({ embeds: [embed], components: [row] });
      await interaction.reply({ content: `✅ 「${title}」を設置しました！`, flags: MessageFlags.Ephemeral });
      return;
    }

    if (cmd === '自販機作成') {
      const name = interaction.options.getString('自販機名').trim();
      const desc = interaction.options.getString('説明')?.trim() || '';

      const existing = Object.values(data.machines).find(m => m.name === name);
      if (existing) {
        await interaction.reply({
          content: `⚠️ 「**${name}**」という名前の自販機はすでに存在します。別の名前を指定してください。`,
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const id = `vm_${Date.now().toString(36)}`;
      data.machines[id] = {
        id,
        name,
        desc,
        items: {},
        panels: [],
      };
      await saveGuildData(guild);

      await interaction.reply({
        content: `✅ 新しい自動販売機「**${name}**」を作成しました！\n続けて \`/自販機商品追加 自販機:${name}\` で商品を追加し、\`/自販機設置 自販機:${name}\` でチャンネルに設置できます。`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (cmd === 'ポイント自販機作成') {
      const name = interaction.options.getString('自販機名', true).trim();
      const desc = interaction.options.getString('説明')?.trim() || 'ポイントで購入できる専用自販機です。';
      if (Object.values(data.machines).some(m => m.name === name)) {
        await interaction.reply({ content: `⚠️ 「**${name}**」という自販機はすでに存在します。`, flags: MessageFlags.Ephemeral });
        return;
      }
      const id = `vm_${Date.now().toString(36)}`;
      data.machines[id] = { id, name, desc, items: {}, panels: [], pointOnly: true, paymentMode: 'points' };
      await saveGuildData(guild);
      await interaction.reply({ content: `✅ ポイント販売自販機「**${name}**」を作成しました！\n\`/自販機商品追加 自販機:${name}\` で商品を追加すると、価格（円）と購入時の付与ポイントを設定できます。\nその後、\`/自販機設置 自販機:${name}\` で設置してください。`, flags: MessageFlags.Ephemeral });
      return;
    }

    if (cmd === '自販機画像設定') {
      const machineId = interaction.options.getString('自販機');
      const machine = data.machines[machineId];
      if (!machine) { await interaction.reply({content:'❌ 指定された自販機が見つかりません。',flags:MessageFlags.Ephemeral}); return; }
      const attachment = interaction.options.getAttachment('画像');
      const url = interaction.options.getString('画像url')?.trim() || attachment?.url || '';
      if (url && !/^https:\/\//i.test(url)) { await interaction.reply({content:'❌ 画像URLはHTTPS形式で指定してください。',flags:MessageFlags.Ephemeral}); return; }
      machine.imageUrl = url || null;
      await saveGuildData(guild);
      await refreshMachinePanels(guild, machine);
      await interaction.reply({content: url ? `✅ 「${machine.name}」の画像を設定しました。既存パネルも更新しました。` : `✅ 「${machine.name}」の画像を削除しました。`,flags:MessageFlags.Ephemeral});
      return;
    }

    if (cmd === '商品画像設定') {
      const machine = data.machines[interaction.options.getString('自販機')];
      const productName = interaction.options.getString('商品名');
      const item = machine ? Object.values(machine.items || {}).find(i => i.name === productName) : null;
      if (!item) { await interaction.reply({content:'❌ 自販機または商品名が見つかりません。',flags:MessageFlags.Ephemeral}); return; }
      const attachment = interaction.options.getAttachment('画像');
      const url = interaction.options.getString('画像url')?.trim() || attachment?.url || '';
      if (url && !/^https:\/\//i.test(url)) { await interaction.reply({content:'❌ 画像URLはHTTPS形式で指定してください。',flags:MessageFlags.Ephemeral}); return; }
      item.imageUrl = url || null;
      await saveGuildData(guild);
      await refreshMachinePanels(guild, machine);
      await interaction.reply({content: url ? `✅ 商品「${item.name}」の画像を設定しました。` : `✅ 商品「${item.name}」の画像を削除しました。`,flags:MessageFlags.Ephemeral});
      return;
    }

    if (cmd === '自販機商品追加') {
      const machineId = interaction.options.getString('自販機');
      const machine = data.machines[machineId];
      if (!machine) {
        await interaction.reply({
          content: '❌ 指定された自販機が見つかりません。先に `/自販機作成` で自販機を作成してください。',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const modal = new ModalBuilder()
        .setCustomId(`vending_add_modal:${machineId}`)
        .setTitle(`🏪 ${machine.name} — 商品登録`.slice(0, 45));

      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('item_name')
            .setLabel('商品名（既存と同じ名前なら在庫が追加されます）')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('例: 〖💎〗 石垢バウンティ')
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
            .setCustomId('item_infinite')
            .setLabel('無限在庫にする場合は「無限」と入力（通常は空欄）')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('無限 / 空欄（1行＝1在庫）')
            .setRequired(false)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('item_desc')
            .setLabel(machine.pointOnly ? '購入時に付与するポイント数（必須）' : '最大購入数（省略で1）')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder(machine.pointOnly ? '例: 100' : '例: 1')
            .setRequired(false)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('item_stocks')
            .setLabel('納品データ（通常は1行1在庫 / 無限時は全体が1セット）')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('例:\nhttps://example.com/link1')
            .setRequired(true)
        )
      );

      await interaction.showModal(modal);
      return;
    }

    if (cmd === '自販機設置') {
      const machineId = interaction.options.getString('自販機');
      const machine = data.machines[machineId];
      if (!machine) {
        await interaction.reply({
          content: '❌ 指定された自販機が見つかりません。先に `/自販機作成` で自販機を作成してください。',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const payload = buildVendingPayload(guild, machine);
      const msg = await interaction.channel.send(payload);
      if (!machine.panels) machine.panels = [];
      machine.panels.push({ channelId: interaction.channel.id, messageId: msg.id });
      await saveGuildData(guild);

      await interaction.reply({
        content: `✅ 「**${machine.name}**」のパネルをこのチャンネルに設置しました！`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (cmd === '自販機在庫確認') {
      const machineId = interaction.options.getString('自販機');
      const deleteItemName = interaction.options.getString('削除する商品');
      const deleteMachine = interaction.options.getBoolean('自販機ごと削除');

      if (deleteMachine) {
        if (!machineId || !data.machines[machineId]) {
          await interaction.reply({ content: '⚠️ 削除する `自販機` を選択してください。', flags: MessageFlags.Ephemeral });
          return;
        }
        const mName = data.machines[machineId].name;
        delete data.machines[machineId];
        await saveGuildData(guild);
        await interaction.reply({ content: `🗑️ 自販機「**${mName}**」を削除しました。`, flags: MessageFlags.Ephemeral });
        return;
      }

      if (deleteItemName) {
        let deleted = false;
        for (const m of Object.values(data.machines)) {
          const matchedItem = m.items && Object.values(m.items).find(item => item.name === deleteItemName);
          if (matchedItem) {
            const deletedName = matchedItem.name;
            delete m.items[matchedItem.id];
            await saveGuildData(guild);
            await refreshMachinePanels(guild, m);
            await interaction.reply({
              content: `🗑️ 「${m.name}」から商品「**${deletedName}**」を削除しました。`,
              flags: MessageFlags.Ephemeral,
            });
            deleted = true;
            break;
          }
        }
        if (!deleted) {
          await interaction.reply({ content: '❌ 指定された商品名が見つかりませんでした。', flags: MessageFlags.Ephemeral });
        }
        return;
      }

      const targetMachines = machineId && data.machines[machineId]
        ? [data.machines[machineId]]
        : Object.values(data.machines);

      if (targetMachines.length === 0) {
        await interaction.reply({
          content: '現在作成されている自販機はありません。`/自販機作成` から作成できます。',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const sections = targetMachines.map(m => {
        const items = Object.values(m.items || {});
        if (items.length === 0) {
          return `### 🏪 ${m.name}\n（商品はまだ登録されていません）`;
        }
        const itemLines = items.map(
          i => `• **${i.name}**（ID: \`${i.id}\`）| ¥${i.price} | 在庫: **${i.infinite ? '♾️ 無限' : `${i.stocks.length}個`}**`
        );
        return `### 🏪 ${m.name}\n${itemLines.join('\n')}`;
      });

      await interaction.reply({
        content: `📦 **自販機・在庫一覧**\n${sections.join('\n\n')}\n\n※商品を削除する場合は、\`削除する商品\` に商品名を入力してください。`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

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

  if (interaction.isStringSelectMenu()) {
    const guild = interaction.guild;
    if (!guild) return;
    const data = getGuildData(guild.id);

    if (interaction.customId.startsWith('ticket_create_select_')) {
      if (isBlacklisted(data, interaction.user.id)) { await interaction.reply({content:'❌ 現在チケットを作成できません。',flags:MessageFlags.Ephemeral}); return; }
      const catId = interaction.customId.replace('ticket_create_select_', '');
      const categoryType = interaction.values[0];
      await interaction.showModal(buildTicketModal(categoryType, catId));
      return;
    }

    if (interaction.customId.startsWith('vending_select:')) {
      const machineId = interaction.customId.split(':')[1];
      const machine = data.machines[machineId];
      if (isBlacklisted(data, interaction.user.id)) { await interaction.reply({ content: '❌ 現在購入機能を利用できません。', flags: MessageFlags.Ephemeral }); return; }

      // ① 未記入の実績レビューが残っている場合は次の購入をブロック
      const pendingOrder = findPendingReviewOrder(data, interaction.user.id);
      if (pendingOrder && !isStaffMember(interaction, data)) {
        const reviewRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`open_review_modal:${guild.id}:${interaction.user.id}::${pendingOrder.id}`)
            .setLabel('✍️ 実績レビューを記入する')
            .setStyle(ButtonStyle.Success)
        );
        await interaction.reply({
          content:
            `⚠️ 前回の商品「**${pendingOrder.productName}**」（注文: **${pendingOrder.id}**）の実績レビューがまだ未記入です。\n` +
            `下のボタンからレビューを投稿してから、次の商品を購入してください！`,
          components: [reviewRow],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const activeOrder = Object.values(data.orders || {}).find(o =>
        o.buyerId === interaction.user.id &&
        [ORDER_STATES.WAITING_PAYMENT, ORDER_STATES.PAYMENT_REVIEW, ORDER_STATES.PAID].includes(o.state)
      );
      if (activeOrder && !isStaffMember(interaction, data)) {
        await interaction.reply({
          content: `⚠️ 未完了の注文 **${activeOrder.id}** があります。先にその注文の支払い・納品を完了してください。`,
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const itemId = interaction.values[0];
      const item = machine?.items?.[itemId];

      if (!machine || !isItemAvailable(item)) {
        await interaction.reply({ content: '❌ 申し訳ありません、この商品はたった今売り切れました。', flags: MessageFlags.Ephemeral });
        if (machine) await refreshMachinePanels(guild, machine);
        return;
      }

      const buyerData = getUserData(data, interaction.user.id);
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const reservedContent = item.infinite ? item.stocks[0] : item.stocks.shift();
      const vipRate = data.config.vipRoleId && buyerData.purchases >= (data.config.vipThreshold || 10) ? Number(data.config.vipDiscountRate || 0) : 0;
      const vipDiscount = Math.floor(item.price * Math.min(100, Math.max(0, vipRate)) / 100);
      const orderId = nextOrderNumber(data);
      const order = {
        id: orderId, buyerId: interaction.user.id, productName: item.name, amount: item.price - vipDiscount,
        machineId, itemId, infinite: Boolean(item.infinite), reservedContent,
        guildId: guild.id, channelId: null,
        state: item.price === 0 ? ORDER_STATES.PAID : ORDER_STATES.WAITING_PAYMENT, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        discount: vipDiscount, couponCode: null, responseStartedAt: null, responseCompletedAt: null,
        reservationExpiresAt: new Date(Date.now() + RESERVATION_TIMEOUT_MS).toISOString(), stockReturned: false,
        originalAmount: item.price, itemPrice: item.price, pointsBefore: normalizePoints(buyerData.points), pointsUsed: 0,
        pointsEarned: machine.pointOnly ? normalizePoints(item.rewardPoints) : pointsForPurchase(item.price), pointsAppliedAt: null, pointsAwardedAt: null,
        paymentMethod: item.price === 0 ? '無料' : 'PayPay', pointOnly: Boolean(machine.pointOnly),
      };
      data.orders[orderId] = order;
      await saveGuildData(guild);
      if (!item.infinite) await refreshMachinePanels(guild, machine);
      if (order.state === ORDER_STATES.WAITING_PAYMENT) scheduleOrderExpiry(guild, order);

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
        topic: `vending:${orderId}:${machineId}:${itemId}:${interaction.user.id}`,
        permissionOverwrites: overwrites,
      });
      order.channelId = ch.id;
      await saveGuildData(guild);

      const isFree = Number(order.amount) === 0;

      // 0円商品は先に納品し、商品を試した後に実績レビューを投稿してもらう
      let freeDelivered = false;
      if (isFree) {
        order.reviewRequired = true;
        try {
          await deliverOrderToBuyer(guild, order);
          order.state = ORDER_STATES.DELIVERED;
          order.updatedAt = new Date().toISOString();
          await saveGuildData(guild);
          freeDelivered = true;
        } catch (err) {
          console.error('無料商品自動納品エラー:', err);
        }
      }

      const embed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle(isFree ? `🎁 ${machine.name} — 無料受け取り` : `🛒 ${machine.name} — お支払い手続き`)
        .setDescription(
          isFree
            ? (freeDelivered
                ? `<@${interaction.user.id}> さん、ご利用ありがとうございます！\n📦 商品をDM（受信できない場合はこのチャンネル）へお届けしました。まず商品をお試しください。\n📝 お試し後、下の **「✍️ 実績レビューを記入する」** から感想を投稿してください。\n※実績投稿まで次回購入とチケット削除はできません。`
                : `<@${interaction.user.id}> さん、ご利用ありがとうございます！\n⚠️ 商品の自動納品に失敗しました。スタッフにお問い合わせください。`)
            : `<@${interaction.user.id}> さん、ご購入ありがとうございます！\n` +
              `注文番号 **${orderId}** を発行しました。\n` +
              `${machine.pointOnly ? '① PayPay URLを送信 → ② スタッフが認証 → ③ ポイントを自動付与' : '① クーポンがあれば適用 → ② ポイント利用（任意） → ③ 残額があればPayPay URLを送信 → ④ スタッフが認証 → ⑤ DM・購入チケットへ自動納品 → ⑥ 実績レビュー記入'}\n` +
              `🪙 現在ポイント: **${normalizePoints(buyerData.points)} pt** / 購入後付与: **${order.pointsEarned} pt**${machine.pointOnly ? '（設定値）' : '（商品価格の50%）'}\n` +
              `支払い確認期限: <t:${Math.floor(new Date(order.reservationExpiresAt).getTime() / 1000)}:R>`
        )
        .addFields(
          { name: '自販機', value: machine.name, inline: true },
          { name: '購入商品', value: item.name, inline: true },
          { name: 'お支払い金額', value: `**${order.amount.toLocaleString('ja-JP')}円**`, inline: true },
          { name: '保有ポイント', value: `**${normalizePoints(buyerData.points)} pt**`, inline: true },
          { name: 'ポイント利用', value: machine.pointOnly ? 'この自販機では利用不可' : '購入者がボタンで選択', inline: true },
          { name: '購入時付与予定', value: `**${order.pointsEarned} pt**${machine.pointOnly ? '（設定値）' : '（商品価格の50%）'}`, inline: true },
          { name: '現在在庫', value: item.infinite ? '♾️ 無限' : `${item.stocks.length}個`, inline: true },
          { name: '注文状態', value: order.state, inline: true },
          { name: '商品情報', value: productInfo(item).slice(0, 1024) || '商品説明はありません。', inline: false },
        );
      if (item.imageUrl) embed.setImage(item.imageUrl);

      const orderComponents = buildOrderComponents(order);
      if (!isFree) {
        orderComponents.unshift(buildOrderBuyerRow(order));
        orderComponents.push(new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('ticket_close_btn').setLabel('🗑️ チケットを削除').setStyle(ButtonStyle.Danger)
        ));
      }

      const staffPing = data.config.staffRoleId ? `<@&${data.config.staffRoleId}>` : '';
      await ch.send({ content: `${staffPing} <@${interaction.user.id}>`, embeds: [embed], components: orderComponents });
      await interaction.editReply({ content: `✅ 専用購入チャンネルを作成しました → <#${ch.id}>\n🪙 購入前の現在ポイント: **${normalizePoints(buyerData.points)} pt**` });
      return;
    }
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId.startsWith('escrow_payment_modal:')) {
      const chId = interaction.customId.split(':')[1];
      const data = getGuildData(interaction.guild?.id || '');
      const escrow = data.escrows?.[chId];
      if (!escrow || escrow.buyerId !== interaction.user.id) {
        await interaction.reply({ content: '❌ 仲介チケットまたは買い手情報が見つかりません。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (escrow.step !== 2) {
        await interaction.reply({ content: '❌ 現在は支払いURLを送信する段階ではありません。', flags: MessageFlags.Ephemeral });
        return;
      }

      const paymentUrl = interaction.fields.getTextInputValue('escrow_payment_url').trim();
      if (!/^https?:\/\//i.test(paymentUrl)) {
        await interaction.reply({ content: '❌ http:// または https:// から始まるURLを入力してください。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (escrow.depositConfirmedAt) {
        await interaction.reply({ content: '❌ すでにオーナーが着金確認済みのため、支払いURLは変更できません。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (escrow.paymentUrl === paymentUrl) {
        await interaction.reply({ content: 'ℹ️ 同じ支払いURLはすでに送信されています。オーナーの着金確認をお待ちください。', flags: MessageFlags.Ephemeral });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const isResubmission = Boolean(escrow.paymentUrl);
      if (escrow.paymentUrl) {
        escrow.paymentUrlHistory = Array.isArray(escrow.paymentUrlHistory) ? escrow.paymentUrlHistory : [];
        escrow.paymentUrlHistory.push({
          url: escrow.paymentUrl,
          submittedAt: escrow.paymentSubmittedAt || new Date().toISOString(),
          submittedBy: escrow.paymentSubmittedBy || escrow.buyerId,
        });
        escrow.paymentUrlHistory = escrow.paymentUrlHistory.slice(-10);
      }
      escrow.paymentUrl = paymentUrl;
      escrow.paymentSubmittedAt = new Date().toISOString();
      escrow.paymentSubmittedBy = interaction.user.id;
      escrow.lastProgressAt = new Date().toISOString();
      await saveGuildData(interaction.guild);
      scheduleEscrowTimeout(interaction.guild, chId, escrow);

      const owner = escrow.ownerId ? await client.users.fetch(escrow.ownerId).catch(() => null) : null;
      if (owner) {
        const ownerPaymentRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setLabel('🔗 支払いURLを開く').setStyle(ButtonStyle.Link).setURL(paymentUrl),
        );
        await owner.send({
          content:
            `💴 仲介「${escrow.itemName}」について、買い手 <@${escrow.buyerId}> から支払いURLが届きました。\n` +
            `金額: **${escrow.priceInfo}**\n` +
            `内容を確認して着金したら、チケットの「💴 オーナーへの入金確認」を押してください。`,
          components: [ownerPaymentRow],
        }).catch(() => {});
      }

      const dmAnnouncement =
        `📣 仲介「${escrow.itemName}」の進行案内です。\n` +
        `支払いURLがオーナーへ送信されました。アカウント情報が引き渡された後は、**買い手と売り手のDMで情報を確認し、メールアドレス・パスワード等を変更してください**。\n` +
        `変更・ログイン確認が完了したら、チケットの「🔑 ログイン確認済み」を押してください。`;
      for (const userId of [escrow.buyerId, escrow.sellerId].filter(Boolean)) {
        try {
          const user = await client.users.fetch(userId);
          await user.send(dmAnnouncement);
        } catch {}
      }

      try {
        const ch = await interaction.guild.channels.fetch(chId);
        if (ch?.isTextBased()) {
          const panel = await ch.messages.fetch(escrow.panelMessageId).catch(() => null);
          if (panel) await panel.edit({ embeds: [buildEscrowStatusEmbed(escrow)], components: buildEscrowButtons(interaction.guild.id, chId, escrow) });
          await ch.send({
            embeds: [buildEscrowNoticeEmbed(
              isResubmission ? '🔁 支払いURLを更新しました' : '🔗 支払いURLを受信しました',
              `<@${escrow.buyerId}> が支払いURLを送信しました。\n\n` +
              `オーナーの着金確認をお待ちください。\n` +
              `次の段階では、買い手と売り手がDMでアカウント情報を確認・変更してください。\n` +
              `⚠️ 公開チャンネルにはパスワードを送信しないでください。`,
              0xF1C40F,
            )],
          });
        }
      } catch {}

      await interaction.editReply({ content: '✅ 支払いURLをオーナーへ送信しました。着金確認後、オーナーがチケットの入金確認ボタンを押します。' });
      return;
    }

    if (interaction.customId.startsWith('order_coupon_modal:')) {
      const orderId = interaction.customId.split(':')[1];
      const order = getGuildData(interaction.guild?.id || '').orders?.[orderId];
      if (!order) {
        await interaction.reply({ content: '❌ 注文データが見つかりません。', flags: MessageFlags.Ephemeral });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const rawCode = interaction.fields.getTextInputValue('coupon_code');
      const result = await applyOrderCoupon(interaction.guild, order, interaction.user.id, rawCode);
      if (!result.ok) {
        await interaction.editReply({ content: result.error });
        return;
      }

      const isNowFree = Number(order.amount) === 0;
      const updatedEmbed = isNowFree
        ? new EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle('🎁 クーポン適用 — 無料受け取り')
            .setDescription(
              result.freeDelivered
                ? `<@${order.buyerId}> さん、クーポン **${result.code}** の適用で **0円** になりました！\n📦 商品を先にお届けしました。まず商品をお試しいただき、その後「✍️ 実績レビューを記入する」から感想をご投稿ください。\n※実績投稿まで次回購入とチケット削除はできません。`
                : `<@${order.buyerId}> さん、クーポン **${result.code}** の適用で **0円** になりましたが、自動納品に失敗しました。スタッフにお問い合わせください。`
            )
            .addFields(
              { name: '注文番号', value: order.id, inline: true },
              { name: '商品', value: order.productName, inline: true },
              { name: '金額', value: `**0円**（\`${result.code}\` で -${result.discount.toLocaleString('ja-JP')}円）`, inline: true },
              { name: '注文状態', value: order.state, inline: true },
            )
        : buildOrderEmbed(order);

      const updatedComponents = isNowFree
        ? buildOrderComponents(order)
        : [
            buildOrderBuyerRow(order),
            ...buildOrderComponents(order),
            new ActionRowBuilder().addComponents(
              new ButtonBuilder().setCustomId('ticket_close_btn').setLabel('🗑️ チケットを削除').setStyle(ButtonStyle.Danger)
            ),
          ];

      if (interaction.message) {
        try {
          await interaction.message.edit({ embeds: [updatedEmbed], components: updatedComponents });
        } catch {}
      } else if (order.channelId) {
        try {
          const ch = await interaction.guild.channels.fetch(order.channelId);
          if (ch?.isTextBased()) await ch.send({ embeds: [updatedEmbed], components: updatedComponents });
        } catch {}
      }

      await interaction.editReply({
        content: isNowFree
          ? `✅ クーポン **${result.code}** を適用しました！（${result.beforeAmount.toLocaleString('ja-JP')}円 → **0円**）${result.freeDelivered ? '\n📦 商品を先に納品しました。お試し後に実績レビューをご投稿ください。' : '\n⚠️ 自動納品に失敗したため、スタッフにお問い合わせください。'}`
          : `✅ クーポン **${result.code}** を適用しました！（${result.beforeAmount.toLocaleString('ja-JP')}円 → **${order.amount.toLocaleString('ja-JP')}円** / -${result.discount.toLocaleString('ja-JP')}円）\nそのまま「💴 PayPay URLを送る（購入者）」へ進んでください。`,
      });
      return;
    }

    if (interaction.customId.startsWith('order_paypay_modal:')) {
      const orderId = interaction.customId.split(':')[1]; const order = getGuildData(interaction.guild?.id || '').orders?.[orderId];
      if (!order || order.buyerId !== interaction.user.id) { await interaction.reply({content:'❌ 注文が見つかりません。',flags:MessageFlags.Ephemeral}); return; }
      if (![ORDER_STATES.WAITING_PAYMENT, ORDER_STATES.PAYMENT_REVIEW].includes(order.state)) { await interaction.reply({content:'❌ この注文はすでにキャンセルまたは処理済みです。新しく購入し直してください。',flags:MessageFlags.Ephemeral}); return; }
      order.paypayUrl = interaction.fields.getTextInputValue('paypay_url').trim(); order.paypaySubmittedAt = new Date().toISOString();
      order.state = ORDER_STATES.PAYMENT_REVIEW;
      order.reservationExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      await saveGuildData(interaction.guild);
      const approveRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`order_payment:${order.id}`).setLabel('✅ 支払いを認証').setStyle(ButtonStyle.Success),
      );
      if (/^https?:\/\//i.test(order.paypayUrl)) approveRow.addComponents(new ButtonBuilder().setLabel('🔗 PayPayを開く').setStyle(ButtonStyle.Link).setURL(order.paypayUrl));
      await sendLog(interaction.guild, `💴 PayPay URL受信\n注文: **${order.id}**\n購入者: <@${order.buyerId}>\n金額: **${Number(order.amount).toLocaleString('ja-JP')}円**${order.couponCode ? `（クーポン \`${order.couponCode}\` 適用済み）` : ''}\nURL（長押しでコピー）: ${order.paypayUrl}`, [], [approveRow]);
      if (order.channelId) {
        try {
          const orderChannel = await interaction.guild.channels.fetch(order.channelId);
          if (orderChannel?.isTextBased()) await orderChannel.send({ content: '⏳ PayPay URLを受信しました。スタッフの支払い認証をお待ちください。', embeds: [buildOrderEmbed(order)], components: buildOrderComponents(order) });
        } catch {}
      }
      await interaction.reply({content:'✅ PayPay URLをスタッフへ送信しました。認証後に商品を受け取れるようになります。',flags:MessageFlags.Ephemeral}); return;
    }
    if (interaction.customId.startsWith('review_submit_modal:')) {
      const reviewParts = interaction.customId.split(':');
      const targetGuildId = reviewParts[1];
      const reviewOrderId = reviewParts[2] || null;
      const escrowChannelId = reviewOrderId?.startsWith('escrow-') ? reviewOrderId.slice('escrow-'.length) : null;
      const targetGuild = client.guilds.cache.get(targetGuildId) || interaction.guild;
      if (!targetGuild) {
        await interaction.reply({ content: '❌ 対象サーバーが見つかりませんでした。', flags: MessageFlags.Ephemeral });
        return;
      }

      const gData = getGuildData(targetGuild.id);
      if (gData.blacklist?.[interaction.user.id]) { await interaction.reply({content:'❌ 現在レビュー投稿を利用できません。',flags:MessageFlags.Ephemeral}); return; }
      const productName = interaction.fields.getTextInputValue('rev_product').trim();
      const ratingValues = interaction.fields.getStringSelectValues('rev_rating');
      const rating = Math.min(5, Math.max(1, parseInt(ratingValues?.[0] || '5', 10)));
      const reviewText = interaction.fields.getTextInputValue('rev_comment').trim();
      const uploadedFiles = interaction.fields.getUploadedFiles('rev_screenshot');
      const screenshot = uploadedFiles && uploadedFiles.size > 0 ? uploadedFiles.first() : null;
      const existingReviewOrder = reviewOrderId && !reviewOrderId.startsWith('escrow-') ? gData.orders?.[reviewOrderId] : null;
      const existingReviewEscrow = escrowChannelId ? gData.escrows?.[escrowChannelId] : null;
      if (existingReviewOrder?.reviewSubmittedAt || existingReviewEscrow?.achievementPostedAt) {
        await interaction.reply({ content: '✅ この取引の実績はすでに投稿済みです。', flags: MessageFlags.Ephemeral });
        return;
      }

      let postChannel = null;
      if (gData.config.achievementChannelId) {
        try {
          postChannel = await targetGuild.channels.fetch(gData.config.achievementChannelId);
        } catch {}
      }
      if (!postChannel && interaction.channel && interaction.guild) {
        postChannel = interaction.channel;
      }

      if (!postChannel) {
        await interaction.reply({
          content: '⚠️ 実績チャンネルが未設定のため投稿できませんでした。管理者に `/初期設定 実績チャンネル` の設定を依頼してください。',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      if (escrowChannelId) {
        const escrow = gData.escrows?.[escrowChannelId];
        if (!escrow || escrow.step !== 6) {
          await interaction.editReply({ content: '❌ 完了済みの仲介データが見つかりません。' });
          return;
        }
        await sendAchievement(postChannel, interaction.user, {
          achievementType: 'escrow',
          escrowData: escrow,
          buyerUser: interaction.user,
          sellerUser: escrow.sellerId ? await client.users.fetch(escrow.sellerId).catch(() => null) : null,
          productName,
          reviewText,
          rating,
          screenshot,
        }, 'manual');
        escrow.achievementPostedAt = new Date().toISOString();
        await saveGuildData(targetGuild);
        setTimeout(async () => {
          try { await (await targetGuild.channels.fetch(escrowChannelId)).delete('仲介実績投稿完了'); } catch {}
        }, 5000);
        await interaction.editReply({ content: '✅ 仲介実績を投稿しました！5秒後に仲介チケットを削除します。' });
        return;
      }

      await sendAchievement(
        postChannel,
        interaction.user,
        {
          productName,
          reviewText,
          rating,
          buyerUser: interaction.user,
          screenshot,
        },
        'manual'
      );

      // ④ レビュー完了時に「購入者ロール」を自動付与
      let buyerRoleGranted = false;
      if (gData.config.buyerRoleId) {
        try {
          const member = await targetGuild.members.fetch(interaction.user.id);
          if (!member.roles.cache.has(gData.config.buyerRoleId)) {
            await member.roles.add(gData.config.buyerRoleId);
            buyerRoleGranted = true;
          }
        } catch (err) {
          console.error('購入者ロール自動付与失敗:', err);
        }
      }

      const reviewOrder = reviewOrderId ? gData.orders?.[reviewOrderId] : null;
      if (reviewOrder) {
        reviewOrder.reviewSubmittedAt = new Date().toISOString();
        if (reviewOrder.amount === 0 && reviewOrder.state === ORDER_STATES.PAID) {
          const freeContent = String(reviewOrder.reservedContent ?? '');
          try {
            const buyer = await client.users.fetch(reviewOrder.buyerId);
            await buyer.send(`🎁 無料商品「${reviewOrder.productName}」の納品データです\n\n${freeContent}`.slice(0, 2000));
            reviewOrder.state = ORDER_STATES.DELIVERED;
            reviewOrder.purchasedAt = new Date().toISOString();
            reviewOrder.deliveredAt = new Date().toISOString();
          } catch (e) {
            console.error('無料商品DM納品失敗:', e);
            try {
              const orderChannel = reviewOrder.channelId ? await targetGuild.channels.fetch(reviewOrder.channelId) : null;
              if (orderChannel?.isTextBased()) {
                await orderChannel.send(`⚠️ <@${reviewOrder.buyerId}> さんのDMを受信できないため、こちらに納品します。\n🎁 無料商品「${reviewOrder.productName}」の納品データです\n\n${freeContent}`.slice(0, 2000));
                reviewOrder.state = ORDER_STATES.DELIVERED;
                reviewOrder.purchasedAt = new Date().toISOString();
                reviewOrder.deliveredAt = new Date().toISOString();
              } else {
                await sendLog(targetGuild, `⚠️ 無料商品の自動納品に失敗 | 注文: ${reviewOrder.id} | ${e.message}`);
              }
            } catch (e2) {
              await sendLog(targetGuild, `⚠️ 無料商品の自動納品に失敗 | 注文: ${reviewOrder.id} | ${e2.message}`);
            }
          }
        }
        await saveGuildData(targetGuild);
        if (reviewOrder.channelId) setTimeout(async () => { try { const ch=await targetGuild.channels.fetch(reviewOrder.channelId); await ch.delete('実績レビュー投稿完了'); } catch {} }, 5000);
      } else if (interaction.channelId) {
        try {
          const reviewChannel = await targetGuild.channels.fetch(interaction.channelId);
          if (reviewChannel && /^(買取|販売|質問|購入-)/.test(reviewChannel.name)) {
            setTimeout(async () => { try { await reviewChannel.delete('実績レビュー投稿完了'); } catch {} }, 5000);
          }
        } catch {}
      }

      await interaction.editReply({
        content: `✅ 実績レビューを投稿しました！ありがとうございます！\n` +
          `📌 次回の自販機購入が利用できるようになりました。\n` +
          `🗑️ 購入チャンネルは5秒後に自動削除されます。 → <#${postChannel.id}>` +
          `${buyerRoleGranted ? `\n👑 <@&${gData.config.buyerRoleId}> を付与しました！` : ''}`,
      });
      return;
    }

    const guild = interaction.guild;
    if (!guild) return;
    const data = getGuildData(guild.id);

    if (interaction.customId.startsWith('escrow_create_modal_')) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const catId = interaction.customId.replace('escrow_create_modal_', '');

      const sellerRaw = interaction.fields.getTextInputValue('escrow_seller').trim();
      const itemName = interaction.fields.getTextInputValue('escrow_item').trim();
      const priceInfo = interaction.fields.getTextInputValue('escrow_price').trim();

      let sellerMember = null;
      const numericId = sellerRaw.replace(/[^0-9]/g, '');
      if (numericId.length >= 17) {
        try {
          sellerMember = await guild.members.fetch(numericId);
        } catch {}
      }
      if (!sellerMember) {
        try {
          const allMembers = await guild.members.fetch();
          const lower = sellerRaw.replace(/^@/, '').toLowerCase();
          sellerMember = allMembers.find(
            m =>
              !m.user.bot &&
              (m.user.username.toLowerCase() === lower ||
                m.displayName.toLowerCase() === lower ||
                m.user.tag.toLowerCase() === lower)
          );
        } catch {}
      }

      const overwrites = [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: interaction.user.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory],
        },
        {
          id: client.user.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory],
        },
      ];
      if (sellerMember) {
        overwrites.push({
          id: sellerMember.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory],
        });
      }
      if (data.config.staffRoleId) {
        overwrites.push({
          id: data.config.staffRoleId,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory],
        });
      }

      const createOptions = {
        name: `仲介-${interaction.user.username}`.slice(0, 30),
        type: ChannelType.GuildText,
        topic: `escrow:${interaction.user.id}`,
        permissionOverwrites: overwrites,
      };
      if (catId && catId !== 'none' && guild.channels.cache.has(catId)) {
        createOptions.parent = catId;
      }

      const ch = await guild.channels.create(createOptions);

      const escrow = {
        channelId: ch.id,
        buyerId: interaction.user.id,
        sellerId: sellerMember ? sellerMember.id : null,
        sellerRaw,
        ownerId: null,
        itemName,
        priceInfo,
        step: 1,
        credentialsSubmitted: false,
        credentials: [],
        email: '',
        password: '',
        note: '',
        videoUrls: [],
        createdAt: new Date().toISOString(),
        lastProgressAt: new Date().toISOString(),
      };
      data.escrows[ch.id] = escrow;
      await saveGuildData(guild);

      const staffPing = data.config.staffRoleId ? `<@&${data.config.staffRoleId}>` : '';
      const sellerPing = sellerMember ? `<@${sellerMember.id}>` : `（売り手: ${sellerRaw} ※ID未一致の場合はオーナーがチャンネル権限に追加してください）`;

      const statusMsg = await ch.send({
        content: `${staffPing} 買い手: <@${interaction.user.id}> / 売り手: ${sellerPing}`,
        embeds: [buildEscrowStatusEmbed(escrow)],
        components: buildEscrowButtons(guild.id, ch.id, escrow),
      });
      escrow.panelMessageId = statusMsg.id;
      await saveGuildData(guild);
      scheduleEscrowTimeout(guild, ch.id, escrow);

      await interaction.editReply({ content: `✅ 仲介チケットを作成しました → <#${ch.id}>` });
      return;
    }

    if (interaction.customId.startsWith('escrow_cred_modal:')) {
      const credModalParts = interaction.customId.split(':');
      const chId = credModalParts[1];
      const slotIndex = Math.min(2, Math.max(0, Number(credModalParts[2] || 0)));
      const escrow = data.escrows[chId];
      if (!escrow) {
        await interaction.reply({ content: '❌ 仲介データが見つかりません。', flags: MessageFlags.Ephemeral });
        return;
      }

      const label = interaction.fields.getTextInputValue('cred_label').trim();
      const email = interaction.fields.getTextInputValue('cred_email').trim();
      const password = interaction.fields.getTextInputValue('cred_password').trim();
      const note = (interaction.fields.getTextInputValue('cred_note') || '').trim();
      const uploadedVideos = interaction.fields.getUploadedFiles('cred_videos');
      const videoList = uploadedVideos ? [...uploadedVideos.values()] : [];

      if (!Array.isArray(escrow.credentials)) {
        escrow.credentials = escrow.email || escrow.password
          ? [{ label: 'メインアカウント', email: escrow.email || '', password: escrow.password || '' }]
          : [];
      }
      escrow.credentials[slotIndex] = { label, email, password };
      escrow.credentials = escrow.credentials.slice(0, 3);
      const primaryCredential = escrow.credentials[0] || { email: '', password: '' };
      escrow.credentialsSubmitted = escrow.credentials.some(Boolean);
      escrow.email = primaryCredential.email || '';
      escrow.password = primaryCredential.password || '';
      escrow.note = note;
      escrow.videoUrls = videoList.map(v => ({ name: v.name || '動画', url: v.url }));
      escrow.lastProgressAt = new Date().toISOString();
      if (!escrow.sellerId) escrow.sellerId = interaction.user.id;
      await saveGuildData(guild);
      scheduleEscrowTimeout(guild, chId, escrow);

      try {
        const panelMsg = await interaction.channel.messages.fetch(escrow.panelMessageId);
        await panelMsg.edit({
          embeds: [buildEscrowStatusEmbed(escrow)],
          components: buildEscrowButtons(guild.id, chId, escrow),
        });
      } catch {}

      let dmSent = false;
      if (escrow.ownerId) {
        try {
          const ownerUser = await client.users.fetch(escrow.ownerId);
          const videoText =
            escrow.videoUrls.length > 0
              ? escrow.videoUrls.map((v, idx) => `${idx + 1}. [${v.name}](${v.url})`).join('\n')
              : '（モーダルでの動画添付なし・チャンネル投稿を確認）';

          const secretEmbed = new EmbedBuilder()
            .setColor(0xE67E22)
            .setTitle(`🔐 仲介アカウント情報＆動画提出（#${interaction.channel.name}）`)
            .setDescription('内容を確認できたら、下の **「✅ 確認完了にする」** ボタンを押してください。\n（チケット側には「Botの自動確認が完了しました」と表示されます）')
            .addFields(
              { name: '売り手', value: `<@${interaction.user.id}>`, inline: true },
              { name: '買い手', value: `<@${escrow.buyerId}>`, inline: true },
              { name: '提出された動画（ログアウト・削除動画）', value: videoText, inline: false },
              { name: '引き継ぎ補足', value: note || 'なし', inline: false }
            );

          const confirmRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId(`escrow_dm_verify:${guild.id}:${chId}`)
              .setLabel('✅ 確認完了にする（チケットへ反映）')
              .setStyle(ButtonStyle.Success)
          );

          await ownerUser.send({ embeds: [secretEmbed], components: [confirmRow] });
          for (const credential of getEscrowCredentials(escrow)) {
            const cleanSecret = value => String(value || '未登録').replace(/```/g, '` ` `');
            await ownerUser.send(
              `🔐 アカウント${credential.slotIndex + 1}（${credential.label || '名称未設定'}）\n` +
              `長押しでコピーできます。\n\n` +
              `メールアドレス / ログインID\n\`\`\`${cleanSecret(credential.email)}\`\`\`\n\n` +
              `パスワード\n\`\`\`${cleanSecret(credential.password)}\`\`\``
            );
          }
          dmSent = true;
        } catch {}
      }

      await interaction.channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x3498DB)
            .setTitle('🤖 Bot自動確認中...')
            .setDescription(
              `<@${interaction.user.id}> さんから提出されたアカウント情報・確認動画（${escrow.videoUrls.length}本）を **Botが自動で確認しています**。\n` +
              `確認が完了するまで、そのまま少々お待ちください。`
            ),
        ],
      });

      await interaction.reply({
        content: dmSent
          ? `✅ アカウント情報・動画（${escrow.videoUrls.length}本）を受け取りました！現在Botが自動確認を行っています。`
          : `✅ アカウント情報・動画（${escrow.videoUrls.length}本）を受け取りました！（現在確認中）`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (interaction.customId.startsWith('ticket_modal_')) {
      if (isBlacklisted(data, interaction.user.id)) { await interaction.reply({content:'❌ 現在チケットを作成できません。',flags:MessageFlags.Ephemeral}); return; }
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const parts = interaction.customId.split('_');
      const type = parts[2];
      const catId = parts[3];

      const q1 = interaction.fields.getTextInputValue('ticket_q1');
      const q2 = interaction.fields.getTextInputValue('ticket_q2');

      const typeNames = { buy: '販売', sell: '買取', ask: '質問' };
      const prefix = typeNames[type] || '相談';

      const overwrites = [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
        { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory] },
      ];
      if (data.config.staffRoleId) {
        overwrites.push({
          id: data.config.staffRoleId,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
        });
      }

      const createOptions = {
        name: `${prefix}-${interaction.user.username}`.slice(0, 30),
        type: ChannelType.GuildText,
        topic: `ticket:${type}:${interaction.user.id}`,
        permissionOverwrites: overwrites,
      };
      if (catId && catId !== 'none' && guild.channels.cache.has(catId)) {
        createOptions.parent = catId;
      }

      const ch = await guild.channels.create(createOptions);

      const embed = new EmbedBuilder()
        .setColor(type === 'buy' ? 0x2ECC71 : type === 'sell' ? 0xF1C40F : 0x5865F2)
        .setTitle(`🎫 ${prefix}チケット — ${interaction.user.tag}`)
        .addFields(
          { name: '📋 内容・希望商品', value: q1, inline: false },
          { name: '💬 詳細・支払い/受取方法', value: q2, inline: false },
        )
        .setFooter({ text: '取引完了後は「実績レビューを記入」ボタンから感想をご記入ください' });

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`open_review_modal:${guild.id}:${interaction.user.id}:${safeEncodeProductForCustomId(q1)}`)
          .setLabel('✍️ 実績レビューを記入する')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`ticket_complete_role_${interaction.user.id}`)
          .setLabel('👑 購入者ロール付与（スタッフ）')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('ticket_close_btn')
          .setLabel('🗑️ チケットを削除')
          .setStyle(ButtonStyle.Danger)
      );

      const staffPing = data.config.staffRoleId ? `<@&${data.config.staffRoleId}>` : '';
      await ch.send({ content: `${staffPing} <@${interaction.user.id}>`, embeds: [embed], components: [row] });
      await interaction.editReply({ content: `✅ チケットを作成しました → <#${ch.id}>` });
      return;
    }

    if (interaction.customId.startsWith('vending_add_modal:')) {
      const machineId = interaction.customId.split(':')[1];
      const machine = data.machines[machineId];
      if (!machine) {
        await interaction.reply({ content: '❌ 対象の自販機が見つかりませんでした。', flags: MessageFlags.Ephemeral });
        return;
      }

      const name = interaction.fields.getTextInputValue('item_name').trim();
      const price = Math.max(0, parseInt(interaction.fields.getTextInputValue('item_price').replace(/[^0-9]/g, ''), 10) || 0);
      const infRaw = (interaction.fields.getTextInputValue('item_infinite') || '').trim().toLowerCase();
      const isInfinite = ['無限', '無制限', 'inf', 'infinite', 'true', '1'].includes(infRaw);
      const configuredValue = Math.max(0, parseInt((interaction.fields.getTextInputValue('item_desc') || '1').replace(/[^0-9]/g, ''), 10) || 0);
      const maxBuy = machine.pointOnly ? 1 : Math.max(1, configuredValue || 1);
      const rewardPoints = machine.pointOnly ? configuredValue : 0;
      const rawStocks = interaction.fields.getTextInputValue('item_stocks').trim();

      const newStocks = isInfinite
        ? [rawStocks]
        : rawStocks.split(/\r?\n/).map(s => s.trim()).filter(Boolean);

      if (!machine.items) machine.items = {};
      let existing = Object.values(machine.items).find(i => i.name === name);
      if (existing) {
        existing.price = price;
        if (machine.pointOnly) existing.rewardPoints = rewardPoints;
        existing.infinite = isInfinite;
        existing.maxBuy = maxBuy;
        if (isInfinite) {
          existing.stocks = newStocks;
        } else {
          existing.stocks.push(...newStocks);
        }
      } else {
        const id = `item_${Date.now().toString(36)}`;
        machine.items[id] = { id, name, price, desc: '', maxBuy, rewardPoints, stocks: newStocks, infinite: isInfinite };
        existing = machine.items[id];
      }

      await saveGuildData(guild);
      await refreshMachinePanels(guild, machine);

      await interaction.reply({
        content: isInfinite
          ? `✅ 「**${machine.name}**」に **${existing.name}** を **♾️ 無限在庫モード** で登録しました！（価格: ${existing.price}円${machine.pointOnly ? ` / 付与: ${existing.rewardPoints}pt` : ''}）`
          : `✅ 「**${machine.name}**」の **${existing.name}** に在庫を **${newStocks.length}個** 追加しました！（合計在庫: **${existing.stocks.length}個** / 価格: ${existing.price}円${machine.pointOnly ? ` / 付与: ${existing.rewardPoints}pt` : ''}）`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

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

  if (interaction.isButton()) {
    if (interaction.customId.startsWith('review_template:')) {
      const parts = interaction.customId.split(':');
      const targetGuildId = parts[1];
      const expectedBuyerId = parts[2];
      const reviewOrderId = parts[3] || '';
      const templateIndex = Number(parts[4]) || 0;
      const reviewData = getGuildData(targetGuildId);
      if (reviewData.blacklist?.[interaction.user.id]) {
        await interaction.reply({ content: '❌ 現在レビュー投稿を利用できません。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (interaction.user.id !== expectedBuyerId) {
        await interaction.reply({ content: '❌ このボタンは購入した本人だけが押せます。', flags: MessageFlags.Ephemeral });
        return;
      }
      const order = reviewData.orders?.[reviewOrderId];
      const productName = order?.productName || '';
      const template = reviewTemplatesFor(productName)[templateIndex] || reviewTemplateFor(productName);
      if (order?.reviewSubmittedAt) {
        await interaction.reply({ content: '✅ この注文の実績レビューはすでに投稿済みです。', flags: MessageFlags.Ephemeral });
        return;
      }
      const targetGuild = client.guilds.cache.get(targetGuildId) || interaction.guild;
      let postChannel = null;
      if (targetGuild?.settings?.achievementChannelId) {
        try { postChannel = await targetGuild.channels.fetch(targetGuild.settings.achievementChannelId); } catch {}
      }
      if (!postChannel && reviewData.config.achievementChannelId) {
        try { postChannel = await targetGuild.channels.fetch(reviewData.config.achievementChannelId); } catch {}
      }
      if (!postChannel && interaction.channel?.isTextBased()) postChannel = interaction.channel;
      if (!postChannel) {
        await interaction.reply({ content: '⚠️ 実績チャンネルが未設定のため投稿できません。', flags: MessageFlags.Ephemeral });
        return;
      }
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const buyerRoleGranted = await completeReviewSubmission({
        interaction,
        targetGuild,
        gData: reviewData,
        postChannel,
        reviewOrderId,
        productName,
        reviewText: template,
        rating: 5,
      });
      await interaction.editReply({
        content: `✅「${template}」で実績を投稿しました！\n📌 次回の自販機購入が利用できるようになりました。\n🗑️ 購入チャンネルは5秒後に自動削除されます。` +
          `${buyerRoleGranted ? `\n👑 <@&${reviewData.config.buyerRoleId}> を付与しました！` : ''}`,
      });
      return;
    }

    if (interaction.customId.startsWith('open_review_modal:')) {
      const reviewData = getGuildData(interaction.guild?.id || '');
      if (reviewData.blacklist?.[interaction.user.id]) { await interaction.reply({content:'❌ 現在レビュー投稿を利用できません。',flags:MessageFlags.Ephemeral}); return; }
      const parts = interaction.customId.split(':');
      const targetGuildId = parts[1];
      const expectedBuyerId = parts[2];
      const reviewOrderId = parts[4] || '';
      const escrowChannelId = parts[4] === 'escrow' ? parts[5] : null;
      const orderId = escrowChannelId ? `escrow-${escrowChannelId}` : reviewOrderId;
      const orderProduct = orderId && !orderId.startsWith('escrow-') ? reviewData.orders?.[orderId]?.productName || '' : reviewData.escrows?.[escrowChannelId]?.itemName || '';
      const defaultProduct = parts[3] ? decodeURIComponent(parts[3]) : orderProduct;

      if (expectedBuyerId && expectedBuyerId !== 'any' && interaction.user.id !== expectedBuyerId) {
        await interaction.reply({
          content: '❌ このボタンは購入した本人だけが押せます。',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      await interaction.showModal(buildReviewModal(targetGuildId, defaultProduct, orderId));
      return;
    }

    if (interaction.customId.startsWith('escrow_dm_verify:')) {
      const [, targetGuildId, chId] = interaction.customId.split(':');
      const targetGuild = client.guilds.cache.get(targetGuildId);
      if (!targetGuild) {
        await interaction.reply({ content: '❌ 対象サーバーが見つかりませんでした。', flags: MessageFlags.Ephemeral });
        return;
      }

      const gData = getGuildData(targetGuild.id);
      const escrow = gData.escrows[chId];
      if (!escrow) {
        await interaction.reply({ content: '❌ 仲介データが見つかりませんでした（すでにクローズ済み可能性があります）。', flags: MessageFlags.Ephemeral });
        return;
      }

      if (escrow.step !== 3) {
        await interaction.reply({ content: 'ℹ️ すでに確認完了になっています。', flags: MessageFlags.Ephemeral });
        return;
      }

      escrow.lastProgressAt = new Date().toISOString();
      escrow.step = 4;
      await saveGuildData(targetGuild);
      scheduleEscrowTimeout(targetGuild, chId, escrow);

      try {
        const ch = await targetGuild.channels.fetch(chId);
        try {
          const panelMsg = await ch.messages.fetch(escrow.panelMessageId);
          await panelMsg.edit({
            embeds: [buildEscrowStatusEmbed(escrow)],
            components: buildEscrowButtons(targetGuild.id, chId, escrow),
          });
        } catch {}

        await ch.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0x2ECC71)
              .setTitle('✅ Bot自動確認完了')
              .setDescription(
                `アカウント情報・ログアウト動画・ゲーム削除動画の確認が完了しました！\n\n` +
                `👉 オーナーは **「📦 買い手へアカウント情報を引き渡す」** を押して、買い手へDM送信してください。`
              ),
          ],
        });
      } catch (e) {
        console.error('チケット確認完了通知エラー:', e);
        await interaction.reply({ content: '❌ チケットチャンネルへの送信に失敗しました。', flags: MessageFlags.Ephemeral });
        return;
      }

      await interaction.update({
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId(`escrow_dm_verified_done:${chId}`)
              .setLabel('✅ 確認完了としてチケットへ反映済み')
              .setStyle(ButtonStyle.Secondary)
              .setDisabled(true)
          ),
        ],
      });
      return;
    }

    const guild = interaction.guild;
    if (!guild) return;
    const data = getGuildData(guild.id);
    const isStaff =
      interaction.member.permissions.has(PermissionFlagsBits.Administrator) ||
      (data.config.staffRoleId && interaction.member.roles.cache.has(data.config.staffRoleId));

    if (interaction.customId === 'dashboard_refresh') { if (!isStaff) { await interaction.reply({content:'❌ 管理者専用です。',flags:MessageFlags.Ephemeral}); return; } await interaction.update({embeds:[dashboardEmbed(guild,data)],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dashboard_refresh').setLabel('🔄 更新').setStyle(ButtonStyle.Primary))]}); return; }

    if (interaction.customId.startsWith('escrow_submit_payment:')) {
      const chId = interaction.customId.split(':')[1];
      const escrow = data.escrows[chId];
      if (!escrow || interaction.user.id !== escrow.buyerId) {
        await interaction.reply({ content: '❌ このボタンは買い手本人のみ使用できます。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (escrow.step !== 2) {
        await interaction.reply({ content: '❌ 現在は支払いURLを送信する段階ではありません。', flags: MessageFlags.Ephemeral });
        return;
      }
      try {
        const paymentInput = new TextInputBuilder()
          .setCustomId('escrow_payment_url')
          .setLabel('支払いURL')
          .setPlaceholder('https://pay.paypay.ne.jp/...')
          .setStyle(TextInputStyle.Short)
          .setRequired(true);
        const modal = new ModalBuilder()
          .setCustomId(`escrow_payment_modal:${chId}`)
          .setTitle('支払いURLを送信');
        // 古いdiscord.js環境でも確実に表示できる標準ActionRow形式を使用する。
        modal.addComponents(new ActionRowBuilder().addComponents(paymentInput));
        await interaction.showModal(modal);
      } catch (error) {
        console.error('仲介支払いURLモーダル表示エラー:', error);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: '❌ URL入力画面を開けませんでした。Botを再起動してからもう一度お試しください。', flags: MessageFlags.Ephemeral }).catch(() => {});
        }
      }
      return;
    }

    if (interaction.customId.startsWith('escrow_claim:')) {
      if (!isStaff) {
        await interaction.reply({ content: '❌ 仲介の受取はオーナー（スタッフロール）のみ実行できます。', flags: MessageFlags.Ephemeral });
        return;
      }
      const chId = interaction.customId.split(':')[1];
      const escrow = data.escrows[chId];
      if (!escrow) return;

      if (escrow.step !== 1) {
        await interaction.reply({ content: 'ℹ️ この仲介はすでに受付済みです。', flags: MessageFlags.Ephemeral });
        return;
      }
      escrow.ownerId = interaction.user.id;
      escrow.lastProgressAt = new Date().toISOString();
      escrow.step = 2;
      await saveGuildData(guild);
      scheduleEscrowTimeout(guild, chId, escrow);

      await interaction.update({
        embeds: [buildEscrowStatusEmbed(escrow)],
        components: buildEscrowButtons(guild.id, chId, escrow),
      });

      const sellerTarget = escrow.sellerId ? `<@${escrow.sellerId}>` : '売り手の方';
      await interaction.channel.send({
        embeds: [buildEscrowNoticeEmbed(
          '👑 仲介オーナーが受付しました',
          `<@${interaction.user.id}> が仲介を受け取りました。\n` +
          `まず <@${escrow.buyerId}>（買い手）がオーナーへ支払いURLを送信してください。\n` +
          `着金確認後、${sellerTarget} がアカウント情報・ログアウト動画・ゲーム削除動画を提出します。`,
        )],
      });
      return;
    }

    if (interaction.customId.startsWith('escrow_submit_cred:')) {
      const credParts = interaction.customId.split(':');
      const chId = credParts[1];
      const slotIndex = Math.min(2, Math.max(0, Number(credParts[2] || 0)));
      const escrow = data.escrows[chId];
      if (!escrow) return;

      if (escrow.step !== 3) {
        await interaction.reply({ content: '⚠️ オーナーの入金確認後に、アカウント情報を提出できます。', flags: MessageFlags.Ephemeral });
        return;
      }

      if (interaction.user.id === escrow.buyerId) {
        await interaction.reply({ content: '❌ このボタンは売り手専用です（買い手は押せません）。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (escrow.sellerId && interaction.user.id !== escrow.sellerId && !isStaff) {
        await interaction.reply({ content: '❌ この取引の売り手本人だけが提出できます。', flags: MessageFlags.Ephemeral });
        return;
      }

      const modal = new ModalBuilder()
        .setCustomId(`escrow_cred_modal:${chId}:${slotIndex}`)
        .setTitle(`🔐 アカウント${slotIndex + 1}を登録`);

      const labelInput = new TextInputBuilder()
        .setCustomId('cred_label')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('例: メイン / Google連携 / ゲーム用')
        .setRequired(true);

      const emailInput = new TextInputBuilder()
        .setCustomId('cred_email')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('例: example@gmail.com')
        .setRequired(true);

      const passInput = new TextInputBuilder()
        .setCustomId('cred_password')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('例: PassWord1234')
        .setRequired(true);

      const videoUpload = new FileUploadBuilder()
        .setCustomId('cred_videos')
        .setMinValues(slotIndex === 0 ? 1 : 0)
        .setMaxValues(2)
        .setRequired(slotIndex === 0);

      const noteInput = new TextInputBuilder()
        .setCustomId('cred_note')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('例: SNS連携すべて解除済みです')
        .setRequired(false);

      modal.addLabelComponents(
        new LabelBuilder()
          .setLabel('この情報の項目名')
          .setDescription('買い手に表示するアカウント情報の名前を入力してください。')
          .setTextInputComponent(labelInput),
        new LabelBuilder()
          .setLabel('引き継ぎ用メールアドレス / ログインID')
          .setDescription('アカウントのログインIDまたはメールアドレスを入力してください。')
          .setTextInputComponent(emailInput),
        new LabelBuilder()
          .setLabel('パスワード')
          .setDescription('ログインパスワードを入力してください。')
          .setTextInputComponent(passInput),
        new LabelBuilder()
          .setLabel(`ログアウト動画・ゲーム削除動画（最大2本${slotIndex === 0 ? '' : '・任意'}）`)
          .setDescription(slotIndex === 0 ? '①ゲームからのログアウト動画 と ②アプリ削除動画 を選択してください。' : 'アカウント共通の動画を追加・更新する場合だけ選択してください。')
          .setFileUploadComponent(videoUpload),
        new LabelBuilder()
          .setLabel('引き継ぎ補足（任意）')
          .setDescription('連携解除状況や注意事項があれば記入してください。')
          .setTextInputComponent(noteInput)
      );

      await interaction.showModal(modal);
      return;
    }

    if (interaction.customId.startsWith('escrow_verify_media:')) {
      await interaction.reply({ content: 'ℹ️ この確認ボタンは旧形式です。現在は売り手情報の提出後、自動的に入金待ちへ進みます。', flags: MessageFlags.Ephemeral });
      return;
    }

    if (interaction.customId.startsWith('escrow_confirm_paid:')) {
      const chId = interaction.customId.split(':')[1];
      const escrow = data.escrows[chId];
      if (!escrow) return;

      const isOwner = escrow.ownerId && interaction.user.id === escrow.ownerId;
      if (!isStaff && !isOwner) {
        await interaction.reply({
          content: '❌ オーナーへの入金確認は仲介オーナーまたはスタッフのみ押せます。',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      if (escrow.step !== 2) {
        await interaction.reply({ content: '⚠️ 現在はオーナーへの入金確認を行う段階ではありません。', flags: MessageFlags.Ephemeral });
        return;
      }

      escrow.depositConfirmedAt = new Date().toISOString();
      escrow.depositConfirmedBy = interaction.user.id;
      escrow.lastProgressAt = new Date().toISOString();
      escrow.step = 3;
      await saveGuildData(guild);

      await interaction.update({
        embeds: [buildEscrowStatusEmbed(escrow)],
        components: buildEscrowButtons(guild.id, chId, escrow),
      });

      const ownerPing = escrow.ownerId ? `<@${escrow.ownerId}>` : 'オーナー';
      await interaction.channel.send({
        embeds: [buildEscrowNoticeEmbed(
          '💴 オーナーへの入金を確認しました',
          `✅ 仲介オーナーが取引代金（${escrow.priceInfo}）を預かっている状態です。ご安心ください。\n\n` +
          `👉 売り手は上のアカウント登録ボタンから、アカウント情報・動画を提出してください。\n` +
          `👉 ${ownerPing} は提出内容を確認してから、確認完了ボタンを押してください。`,
          0x2ECC71,
        )],
      });
      return;
    }

    if (interaction.customId.startsWith('escrow_deliver:')) {
      if (!isStaff) {
        await interaction.reply({ content: '❌ このボタンはオーナー（スタッフ）のみ実行できます。', flags: MessageFlags.Ephemeral });
        return;
      }
      const chId = interaction.customId.split(':')[1];
      const escrow = data.escrows[chId];
      if (!escrow) return;

      if (escrow.step !== 4) {
        await interaction.reply({ content: '⚠️ 現在はアカウント情報を引き渡す段階ではありません。', flags: MessageFlags.Ephemeral });
        return;
      }

      const credentials = getEscrowCredentials(escrow);
      const cleanSecret = (value) => String(value || '未登録').replace(/```/g, '` ` `');
      const credentialText = credentials.length > 0
        ? credentials.map((credential, idx) =>
            `【アカウント${credential.slotIndex + 1}：${credential.label || '名称未設定'}】\n` +
            `メールアドレス / ログインID\n\`\`\`${cleanSecret(credential.email)}\`\`\`\n` +
            `パスワード\n\`\`\`${cleanSecret(credential.password)}\`\`\``
          ).join('\n\n')
        : '登録されたアカウント情報はありません。';

      let buyer;
      try {
        buyer = await client.users.fetch(escrow.buyerId);
        await buyer.send({
          content: `🤝 仲介「${escrow.itemName}」のアカウント情報です。\n\n${credentialText}\n\nログイン後、メールアドレス・パスワード等を必ず変更してください。変更が完了したら、チケットの「🔑 ログイン確認済み」を押してください。`,
        });
      } catch {
        await interaction.reply({ content: '❌ 買い手へDMを送信できませんでした。買い手のDM受信設定を確認してから再実行してください。', flags: MessageFlags.Ephemeral });
        return;
      }

      if (escrow.sellerId) {
        try {
          const seller = await client.users.fetch(escrow.sellerId);
          await seller.send(`✅ 仲介「${escrow.itemName}」のアカウント情報を買い手へDMで共有しました。買い手がログイン・情報変更を確認した後、オーナーが支払いを行います。`);
        } catch {}
      }

      escrow.buyerDeliverySentAt = new Date().toISOString();
      escrow.buyerDeliverySentBy = interaction.user.id;
      escrow.lastProgressAt = new Date().toISOString();
      escrow.step = 5;
      await saveGuildData(guild);
      scheduleEscrowTimeout(guild, chId, escrow);

      await interaction.update({
        embeds: [buildEscrowStatusEmbed(escrow)],
        components: buildEscrowButtons(guild.id, chId, escrow),
      });

      await interaction.channel.send({
        embeds: [buildEscrowNoticeEmbed(
          '📦 アカウント譲渡作業を開始してください',
          `買い手へアカウント情報をDM送信しました。公開チャンネルには秘密情報を表示していません。\n\n` +
          `👉 **買い手・売り手はDMでアカウント譲渡の作業をしてください。**\n` +
          `👉 買い手はログイン・メールアドレス・パスワード等の変更を確認後、「🔑 ログイン確認済み」を押してください。`,
          0x3498DB,
        )],
      });
      return;
    }

    if (interaction.customId.startsWith('escrow_buyer_confirm:')) {
      const chId = interaction.customId.split(':')[1];
      const escrow = data.escrows[chId];
      if (!escrow) return;
      if (interaction.user.id !== escrow.buyerId) {
        await interaction.reply({ content: '❌ この確認ボタンは買い手本人のみ押せます。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (escrow.step !== 5) {
        await interaction.reply({ content: '⚠️ 現在は買い手のログイン確認を行う段階ではありません。', flags: MessageFlags.Ephemeral });
        return;
      }

      escrow.buyerConfirmedAt = new Date().toISOString();
      escrow.buyerConfirmedBy = interaction.user.id;
      escrow.lastProgressAt = new Date().toISOString();
      await saveGuildData(guild);
      scheduleEscrowTimeout(guild, chId, escrow);
      await interaction.reply({ content: '✅ ログイン確認を記録しました。オーナーが売り手へ支払いを行った後、取引が完了します。', flags: MessageFlags.Ephemeral });
      await interaction.channel.send({
        embeds: [buildEscrowNoticeEmbed(
          '🔑 買い手のログイン確認が完了しました',
          `<@${escrow.buyerId}> がアカウント譲渡・ログイン確認を完了しました。\n\n` +
          `👉 <@${escrow.ownerId || escrow.sellerId}> オーナーは売り手へ実際に支払いを行った後、「💸 売り手への支払い完了」を押してください。`,
          0x2ECC71,
        )],
      });
      return;
    }

    if (interaction.customId.startsWith('escrow_release:')) {
      const chId = interaction.customId.split(':')[1];
      const escrow = data.escrows[chId];
      if (!escrow) return;
      const isOwner = escrow.ownerId && interaction.user.id === escrow.ownerId;
      if (!isStaff && !isOwner) {
        await interaction.reply({ content: '❌ 売り手への支払い完了は仲介オーナーまたはスタッフのみ記録できます。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (escrow.step !== 5) {
        await interaction.reply({ content: '⚠️ 現在は売り手への支払いを記録する段階ではありません。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (!escrow.buyerConfirmedAt) {
        await interaction.reply({ content: '⚠️ 先に買い手がログイン・情報変更を確認する必要があります。', flags: MessageFlags.Ephemeral });
        return;
      }

      escrow.sellerPaidAt = new Date().toISOString();
      escrow.sellerPaidBy = interaction.user.id;
      escrow.lastProgressAt = new Date().toISOString();
      escrow.step = 6;
      await saveGuildData(guild);
      scheduleEscrowTimeout(guild, chId, escrow);

      if (escrow.sellerId) {
        try {
          const seller = await client.users.fetch(escrow.sellerId);
          await seller.send(`💸 仲介「${escrow.itemName}」について、買い手のログイン確認後、オーナーが売り手への支払い完了を記録しました。`);
        } catch {}
      }

      await interaction.update({
        embeds: [buildEscrowStatusEmbed(escrow)],
        components: buildEscrowButtons(guild.id, chId, escrow),
      });
      await interaction.channel.send({
        embeds: [buildEscrowNoticeEmbed(
          '✅ 仲介取引が完了しました',
          `売り手への支払い完了を記録しました。\n\n` +
          `実際の送金はオーナーが手動で行い、Botは状態のみ記録しています。`,
          0x2ECC71,
        )],
      });

      if (data.config.logChannelId) {
        try {
          const logCh = await guild.channels.fetch(data.config.logChannelId);
          await logCh.send({
            content: `🤝 **仲介取引完了ログ** | 買い手: <@${escrow.buyerId}> | 売り手: ${escrow.sellerId ? `<@${escrow.sellerId}>` : escrow.sellerRaw} | オーナー: <@${interaction.user.id}> | 商品: **${escrow.itemName}**（${escrow.priceInfo}）`,
          });
        } catch {}
      }
      return;
    }

    if (interaction.customId.startsWith('ticket_open_btn_')) {
      if (isBlacklisted(data, interaction.user.id)) { await interaction.reply({content:'❌ 現在チケットを作成できません。',flags:MessageFlags.Ephemeral}); return; }
      const parts = interaction.customId.split('_');
      const kind = parts[3];
      const catId = parts[4];
      await interaction.showModal(buildTicketModal(kind, catId));
      return;
    }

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

    if (interaction.customId.startsWith('ticket_complete_role_')) {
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

    if (interaction.customId.startsWith('order_points_pay:')) {
      const orderId = interaction.customId.split(':')[1];
      const order = data.orders[orderId];
      if (!order || order.buyerId !== interaction.user.id) {
        await interaction.reply({ content: '❌ この注文の購入者だけがポイントを利用できます。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (order.state !== ORDER_STATES.WAITING_PAYMENT || order.pointsAppliedAt) {
        await interaction.reply({ content: '❌ この注文ではポイントを利用できません。', flags: MessageFlags.Ephemeral });
        return;
      }
      const buyer = getUserData(data, interaction.user.id);
      const usable = Math.min(normalizePoints(buyer.points), Math.max(0, Number(order.amount) || 0));
      if (usable <= 0) {
        await interaction.reply({ content: '🪙 利用できるポイントがありません。', flags: MessageFlags.Ephemeral });
        return;
      }
      await interaction.deferUpdate();
      buyer.points -= usable;
      buyer.pointsSpent += usable;
      order.pointsUsed = usable;
      order.pointsAppliedAt = new Date().toISOString();
      order.amount = Math.max(0, Number(order.amount) - usable);
      order.paymentMethod = order.amount === 0 ? 'ポイント全額' : 'ポイント＋PayPay';
      order.updatedAt = new Date().toISOString();
      if (order.amount === 0) {
        order.state = ORDER_STATES.PAID;
        order.paymentConfirmedAt = new Date().toISOString();
        await saveGuildData(guild);
        try {
          await deliverOrderToBuyer(guild, order, 'both');
          order.state = ORDER_STATES.DELIVERED;
          await saveGuildData(guild);
        } catch (err) {
          console.error('ポイント全額決済後の自動納品エラー:', err);
          await interaction.editReply({ content: '⚠️ ポイント決済は完了しましたが、納品に失敗しました。スタッフへ連絡してください。', embeds: [buildOrderEmbed(order)], components: buildOrderComponents(order) });
          return;
        }
        await interaction.editReply({ content: `✅ ポイント **${usable} pt** で全額支払いました。DMと購入チケットへ納品しました。`, embeds: [buildOrderEmbed(order)], components: [...buildOrderComponents(order), new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_close_btn').setLabel('🗑️ チケットを削除').setStyle(ButtonStyle.Danger))] });
      } else {
        await saveGuildData(guild);
        await interaction.editReply({ content: `🪙 **${usable} pt** を利用しました。残り **${order.amount}円** はPayPayでお支払いください。`, embeds: [buildOrderEmbed(order)], components: [buildOrderBuyerRow(order), ...buildOrderComponents(order), new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket_close_btn').setLabel('🗑️ チケットを削除').setStyle(ButtonStyle.Danger))] });
      }
      return;
    }

    if (interaction.customId.startsWith('order_coupon_btn:')) {
      const orderId = interaction.customId.split(':')[1];
      const order = data.orders[orderId];
      if (!order || order.buyerId !== interaction.user.id) {
        await interaction.reply({ content: '❌ この注文の購入者だけがクーポンを適用できます。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (order.state !== ORDER_STATES.WAITING_PAYMENT) {
        await interaction.reply({ content: '❌ この注文は支払い待ちではないためクーポンを適用できません。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (order.couponCode) {
        await interaction.reply({ content: `⚠️ すでにクーポン「**${order.couponCode}**」が適用されています。`, flags: MessageFlags.Ephemeral });
        return;
      }
      const modal = new ModalBuilder()
        .setCustomId(`order_coupon_modal:${orderId}`)
        .setTitle('🎟️ クーポンを適用');
      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('coupon_code')
            .setLabel('クーポンコード')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('例: WELCOME10')
            .setRequired(true)
        )
      );
      await interaction.showModal(modal);
      return;
    }

    if (interaction.customId.startsWith('order_payment_url:')) {
      const orderId = interaction.customId.split(':')[1]; const order = data.orders[orderId];
      if (!order || order.buyerId !== interaction.user.id) { await interaction.reply({content:'❌ この注文の購入者だけがPayPay URLを送信できます。',flags:MessageFlags.Ephemeral}); return; }
      const modal = new ModalBuilder().setCustomId(`order_paypay_modal:${orderId}`).setTitle('PayPay URL送信');
      modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('paypay_url').setLabel('PayPayの送金リンク').setStyle(TextInputStyle.Short).setPlaceholder('https://pay.paypay.ne.jp/...').setRequired(true)));
      await interaction.showModal(modal); return;
    }

    if (interaction.customId.startsWith('order_receive:') || interaction.customId.startsWith('order_receive_dm:') || interaction.customId.startsWith('order_receive_channel:')) {
      const receiveMode = interaction.customId.startsWith('order_receive_channel:') ? 'channel' : interaction.customId.startsWith('order_receive_dm:') ? 'dm' : 'auto';
      const orderId = interaction.customId.split(':')[1];
      const order = data.orders[orderId];
      if (!order) {
        await interaction.reply({ content: '❌ 注文データが見つかりません。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (order.buyerId !== interaction.user.id && !isStaffMember(interaction, data)) {
        await interaction.reply({ content: '❌ このボタンは購入した本人またはスタッフのみ押せます。', flags: MessageFlags.Ephemeral });
        return;
      }
      if (order.state !== ORDER_STATES.PAID) {
        await interaction.reply({
          content: order.state === ORDER_STATES.DELIVERED
            ? 'ℹ️ この商品はすでに受け取り済みです。'
            : '⚠️ まだ支払いの認証が完了していません。スタッフの認証をお待ちください。',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      try {
        await deliverOrderToBuyer(guild, order, receiveMode);
        order.state = ORDER_STATES.DELIVERED;
        order.updatedAt = new Date().toISOString();
        await saveGuildData(guild);
      } catch (err) {
        console.error('商品受け取り・納品エラー:', err);
        await interaction.reply({ content: receiveMode === 'dm' ? '❌ DM送信に失敗しました。DiscordのDM設定を確認するか、「このチャンネルで受け取る」を選択してください。' : '❌ 商品の送信に失敗しました。スタッフへご確認ください。', flags: MessageFlags.Ephemeral });
        return;
      }

      await sendLog(guild, `📦 商品受け取り完了 | **${order.id}** | 購入者: <@${order.buyerId}> | 時刻: <t:${Math.floor(Date.now() / 1000)}:f>`);
      await interaction.update({
        content: `✅ <@${order.buyerId}> さんの商品受け取りが完了しました！下のボタンから **実績レビューの記入** をお願いします。\n※レビュー記入後に購入者ロールの付与・チケットの削除・次回購入の解放が行われます。`,
        embeds: [buildOrderEmbed(order)],
        components: [
          ...buildOrderComponents(order),
          new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('ticket_close_btn').setLabel('🗑️ チケットを削除').setStyle(ButtonStyle.Danger)
          ),
        ],
      });
      return;
    }

    if (interaction.customId.startsWith('order_')) {
      if (!isStaffMember(interaction, data)) { await interaction.reply({content:'❌ スタッフ専用です。', flags: MessageFlags.Ephemeral}); return; }
      const [action, orderId] = interaction.customId.split(':');
      const order = data.orders[orderId];
      if (!order) { await interaction.reply({content:'❌ 注文データが見つかりません。', flags: MessageFlags.Ephemeral}); return; }
      if (order.handledBy && order.handledBy !== interaction.user.id && ['order_payment','order_deliver'].includes(action)) { await interaction.reply({content:`❌ この注文は <@${order.handledBy}> が対応中です。`, flags: MessageFlags.Ephemeral}); return; }
      const before = order.state;
      if (action === 'order_start') { if (order.responseStartedAt && order.handledBy !== interaction.user.id) { await interaction.reply({content:`❌ <@${order.handledBy}> が対応中です。`,flags:MessageFlags.Ephemeral}); return; } order.handledBy=interaction.user.id; order.responseStartedAt=new Date().toISOString(); }
      else if (action === 'order_complete') { if (order.handledBy !== interaction.user.id) { await interaction.reply({content:'❌ 対応を開始したスタッフのみ完了できます。',flags:MessageFlags.Ephemeral}); return; } order.responseCompletedAt=new Date().toISOString(); }
      else if (action === 'order_payment') {
        if (![ORDER_STATES.WAITING_PAYMENT, ORDER_STATES.PAYMENT_REVIEW].includes(order.state)) { await interaction.reply({ content: '❌ この注文はすでに認証済み・キャンセル・処理済みです。', flags: MessageFlags.Ephemeral }); return; }
        order.state = ORDER_STATES.PAID;
        order.paymentConfirmedAt = new Date().toISOString();
        await saveGuildData(guild);
        try {
          await deliverOrderToBuyer(guild, order, 'both');
          order.state = ORDER_STATES.DELIVERED;
        } catch (err) {
          console.error('支払い認証後の自動納品エラー:', err);
          order.updatedAt = new Date().toISOString();
          await saveGuildData(guild);
          await interaction.reply({ content: '⚠️ 支払いは認証しましたが、DMと購入チケットへの納品に失敗しました。スタッフが再送してください。', flags: MessageFlags.Ephemeral });
          return;
        }
      }
      else if (action === 'order_cancel') {
        if (![ORDER_STATES.WAITING_PAYMENT, ORDER_STATES.PAYMENT_REVIEW].includes(order.state)) {
          await interaction.reply({ content: '❌ 支払い認証後の注文はキャンセルではなく返金処理を使用してください。', flags: MessageFlags.Ephemeral });
          return;
        }
        order.state = ORDER_STATES.CANCELLED;
        order.cancelledAt = new Date().toISOString();
        order.cancelledBy = interaction.user.id;
        await returnReservedStock(guild, order);
      }
      else if (action === 'order_refund') {
        if (![ORDER_STATES.PAID, ORDER_STATES.DELIVERED].includes(order.state)) {
          await interaction.reply({ content: '❌ 現在の注文状態では返金済みに変更できません。', flags: MessageFlags.Ephemeral });
          return;
        }
        order.state = ORDER_STATES.REFUNDED;
        order.refundedAt = new Date().toISOString();
        order.refundedBy = interaction.user.id;
      }
      else if (action === 'order_deliver') {
        if (order.state !== ORDER_STATES.PAID) { await interaction.reply({content:'❌ 先に支払いの認証を行ってください。', flags: MessageFlags.Ephemeral}); return; }
        try { await deliverOrderToBuyer(guild, order, 'both'); order.state = ORDER_STATES.DELIVERED; }
        catch (err) { console.error('手動納品エラー:', err); await interaction.reply({content:'⚠️ DM送信に失敗しました。購入者のDM設定を確認してください。', flags: MessageFlags.Ephemeral}); return; }
      } else { await interaction.reply({content:'❌ 未対応の操作です。', flags: MessageFlags.Ephemeral}); return; }
      order.handledBy = interaction.user.id; order.updatedAt = new Date().toISOString();
      await saveGuildData(guild);
      if (action === 'order_payment' && order.channelId && interaction.channelId !== order.channelId) {
        try {
          const orderChannel = await guild.channels.fetch(order.channelId);
          if (orderChannel?.isTextBased()) {
            await orderChannel.send({
              content: `✅ <@${order.buyerId}> お支払いの認証と自動納品が完了しました。\nDMとこの購入チケットの両方に納品データを送信しています。下のボタンから実績レビューをお願いします。`,
              embeds: [buildOrderEmbed(order)],
              components: [
                ...buildOrderComponents(order),
                new ActionRowBuilder().addComponents(
                  new ButtonBuilder().setCustomId('ticket_close_btn').setLabel('🗑️ チケットを削除').setStyle(ButtonStyle.Danger)
                ),
              ],
            });
          }
        } catch {}
      }
      await sendLog(guild, `🧾 注文状態変更 | **${order.id}** | ${before} → **${order.state}** | 操作スタッフ: <@${interaction.user.id}> | 時刻: <t:${Math.floor(Date.now()/1000)}:f>`);
      if (action === 'order_payment' && interaction.channelId !== order.channelId) await interaction.update({ content: `✅ 注文 **${order.id}** の支払い認証と自動納品が完了しました。DMと購入チケットの両方へ送信済みです。`, embeds: [], components: [] });
      else await interaction.update({ embeds: [buildOrderEmbed(order)], components: buildOrderComponents(order) });
      return;
    }

    if (interaction.customId.startsWith('vending_approve:')) {
      if (!isStaff) {
        await interaction.reply({ content: '❌ このボタンはスタッフのみ使用できます。', flags: MessageFlags.Ephemeral });
        return;
      }

      const [, machineId, itemId, buyerId] = interaction.customId.split(':');
      const machine = data.machines[machineId];
      const item = machine?.items?.[itemId];

      if (!machine || !isItemAvailable(item)) {
        await interaction.reply({ content: '❌ この商品の在庫が0個のため納品できません。', flags: MessageFlags.Ephemeral });
        return;
      }

      await interaction.deferReply();

      const deliveredContent = item.infinite ? item.stocks[0] : item.stocks.shift();
      if (!item.infinite) {
        await saveGuildData(guild);
        await refreshMachinePanels(guild, machine);
      }

      const reviewBtnRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`open_review_modal:${guild.id}:${buyerId}:${safeEncodeProductForCustomId(item.name)}`)
          .setLabel('✍️ 実績レビューを記入する')
          .setStyle(ButtonStyle.Success)
      );

      let dmSuccess = true;
      try {
        const buyerUser = await client.users.fetch(buyerId);
        const dmEmbed = new EmbedBuilder()
          .setColor(0x2ECC71)
          .setTitle('🎉 ご購入ありがとうございます！（自動納品）')
          .setDescription('📦 **納品データは以下のメッセージに送信しました**（長押しでそのままコピーできます）\nよろしければ下のボタンからレビューのご協力をお願いします！')
          .addFields(
            { name: 'サーバー', value: guild.name, inline: true },
            { name: '自販機', value: machine.name, inline: true },
            { name: '商品名', value: item.name, inline: true },
          )
          .setFooter({ text: '大切に保管してください' });

        await buyerUser.send({ embeds: [dmEmbed], components: [reviewBtnRow] });
        await buyerUser.send(String(deliveredContent ?? '').slice(0, 2000));
      } catch (err) {
        console.error('旧自販機承認DM送信失敗:', err);
        dmSuccess = false;
      }

      const remainLabel = item.infinite ? '♾️ 無限' : `${item.stocks.length}個`;
      if (data.config.logChannelId) {
        try {
          const logCh = await guild.channels.fetch(data.config.logChannelId);
          await logCh.send({
            content: `🧾 **自販機売上ログ** | 自販機: **${machine.name}** | 購入者: <@${buyerId}> | 商品: **${item.name}**（${item.price}円）| 残り在庫: ${remainLabel}`,
          });
        } catch {}
      }

      if (data.config.vendingAchievementChannelId) {
        try {
          const vendAchCh = await guild.channels.fetch(data.config.vendingAchievementChannelId);
          await vendAchCh.send({
            content: `🏪 **自販機実績** | 購入者: <@${buyerId}> | 商品: **${item.name}**（${item.price}円）`,
          });
          await bumpAchievementCounter(guild, vendAchCh, 'vending');
        } catch {}
      }

      if (dmSuccess) {
        await interaction.editReply({
          content: `✅ <@${buyerId}> さんのDMへ **${item.name}** を自動納品しました！（残り在庫: ${remainLabel}）\n<@${buyerId}> さんは下のボタン（またはDMのボタン）から実績レビューを記入できます！`,
          components: [reviewBtnRow],
        });
      } else {
        await interaction.editReply({
          content: `⚠️ <@${buyerId}> さんがDMを拒否しているためDM送信できませんでした。\n（納品データ: ||${deliveredContent}|| ）\n下のボタンから実績レビューを記入できます！`,
          components: [reviewBtnRow],
        });
      }
      return;
    }


    if (interaction.customId === 'ticket_close_btn' || interaction.customId === 'channel_delete_btn') {
      const targetChannel = interaction.channel;
      if (!targetChannel) return;
      if (!canCloseTicket(interaction, data)) {
        await interaction.reply({ content: '❌ チケットを削除できるのは作成者本人またはスタッフのみです。', flags: MessageFlags.Ephemeral });
        return;
      }

      // ② 未レビューの納品済み注文がある場合は購入者本人からの削除をロック
      const orderInChannel = Object.values(data.orders || {}).find(o => o.channelId === targetChannel.id);
      if (
        orderInChannel &&
        (orderInChannel.state === ORDER_STATES.DELIVERED ||
          (Number(orderInChannel.amount) === 0 && orderInChannel.state === ORDER_STATES.PAID)) &&
        orderInChannel.reviewRequired &&
        !orderInChannel.reviewSubmittedAt &&
        !isStaffMember(interaction, data)
      ) {
        await interaction.reply({
          content: '⚠️ 商品受け取り後の **実績レビューを記入してから** チケットを閉じてください。（記入すると自動で削除されます）',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      await interaction.reply({ content: '🗑️ 5秒後にチケットを削除して履歴ログを保存します...' });

      try {
        if (data.escrows && data.escrows[targetChannel.id]) {
          delete data.escrows[targetChannel.id];
          await saveGuildData(guild);
        }
      } catch (e) {
        console.error('仲介データ削除エラー:', e);
      }

      try {
        if (data.config.logChannelId) {
          const logCh = await guild.channels.fetch(data.config.logChannelId);
          const fetched = await targetChannel.messages.fetch({ limit: 100 });
          const sorted = [...fetched.values()].reverse();
          const logText = sorted
            .map(m => `[${new Date(m.createdTimestamp).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })}] ${m.author.tag}: ${m.content || '(埋め込み/添付)'}`)
            .join('\n');

          const file = new AttachmentBuilder(Buffer.from(logText || '履歴なし', 'utf-8'), {
            name: `log-${targetChannel.name}.txt`,
          });
          await logCh.send({
            content: `📁 チケット履歴保存: **#${targetChannel.name}**（クローズ実行: <@${interaction.user.id}>）`,
            files: [file],
          });
        }
      } catch (e) {
        console.error('ログ保存失敗:', e);
      }

      setTimeout(async () => {
        try {
          await targetChannel.delete('チケットクローズ');
        } catch (err) {
          console.error('チャンネル削除失敗:', err);
        }
      }, 5000);
    }
  }
});

client.login(TOKEN);
