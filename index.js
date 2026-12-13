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
} from 'discord.js';

const TOKEN = process.env.TOKEN;

const app = express();
app.get('/', (_req, res) => res.send('alive'));
app.listen(process.env.PORT || 3000);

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

// 連続被り防止用の履歴（直近2件）
let recentProducts = [];
let recentBuyers = [];

function pickWithoutRecent(list, recentList, getKey) {
  const filtered = list.filter(item => !recentList.includes(getKey(item)));
  const pool = filtered.length > 0 ? filtered : list;
  return pick(pool);
}

// 実績を作成して送信する共通関数（カスタム指定にも対応）
async function sendAchievement(channel, fallbackUser, custom = null) {
  let productName;
  let reviewText;
  let rating;
  let buyerId;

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
      if (pool.length) {
        buyer = pickWithoutRecent(pool, recentBuyers, m => m.id);
      }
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

// 24時間以内で「日本時間 1:00〜9:00 の深夜帯」を除いたランダムな遅延時間を生成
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
    // 深夜1時〜8時59分（jstHourが1〜8）は除外し、9:00〜翌0:59のみ採用
    if (jstHour >= 9 || jstHour === 0) {
      validDelays.push(delay);
    }
  }

  return validDelays.sort((a, b) => a - b);
}

// 自動送信のタイマー管理
let scheduledTimers = [];

function clearAllTimers() {
  for (const t of scheduledTimers) clearTimeout(t);
  scheduledTimers = [];
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once(Events.ClientReady, async c => {
  console.log(`ログイン: ${c.user.tag}`);

  const commands = [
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
      .addStringOption(opt =>
        opt
          .setName('商品')
          .setDescription('商品名を選択してください')
          .setRequired(true)
          .addChoices(
            ...PRODUCTS.map(p => ({ name: p.name, value: p.name }))
          )
      )
      .addUserOption(opt =>
        opt
          .setName('購入者')
          .setDescription('購入者を選択してください')
          .setRequired(true)
      )
      .addStringOption(opt =>
        opt
          .setName('レビュー')
          .setDescription('レビュー内容を入力してください')
          .setRequired(true)
      )
      .addIntegerOption(opt =>
        opt
          .setName('星')
          .setDescription('評価（1〜5、未指定なら5）')
          .setMinValue(1)
          .setMaxValue(5)
          .setRequired(false)
      ),
  ];

  try {
    await c.application.commands.set(commands);
    console.log('スラッシュコマンドを登録しました');
  } catch (err) {
    console.error('コマンド登録エラー:', err);
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  // 1. 今すぐ1回送信
  if (interaction.commandName === '実績') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await sendAchievement(interaction.channel, interaction.user);
    await interaction.deleteReply();
    return;
  }

  // 2. 24時間以内に48回ランダム送信（深夜帯除外）
  if (interaction.commandName === '実績自動') {
    clearAllTimers();

    const COUNT = 48;
    const channel = interaction.channel;
    const user = interaction.user;
    const delays = generateActiveDelays(COUNT);

    for (const delay of delays) {
      const timer = setTimeout(async () => {
        try {
          await sendAchievement(channel, user);
        } catch (err) {
          console.error('自動送信エラー:', err);
        } finally {
          scheduledTimers = scheduledTimers.filter(t => t !== timer);
        }
      }, delay);
      scheduledTimers.push(timer);
    }

    const firstMin = Math.round(delays[0] / 60000);
    await interaction.reply({
      content: `✅ このチャンネルで **24時間以内（深夜1時〜朝9時を除く）にランダムで${delays.length}回** の自動送信を開始しました！（1回目は約${firstMin}分後に送信されます）\n※止める場合は \`/実績停止\` を実行してください。`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // 3. 自動送信を停止
  if (interaction.commandName === '実績停止') {
    const remaining = scheduledTimers.length;
    clearAllTimers();
    await interaction.reply({
      content: remaining > 0
        ? `🛑 残り **${remaining}回** の自動送信予約をすべて停止しました。`
        : '現在予約されている自動送信はありません。',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // 4. 内容を指定して投稿
  if (interaction.commandName === '実績指定') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const productName = interaction.options.getString('商品');
    const buyer = interaction.options.getUser('購入者');
    const reviewText = interaction.options.getString('レビュー');
    const rating = interaction.options.getInteger('星') ?? 5;

    await sendAchievement(interaction.channel, interaction.user, {
      productName,
      buyerId: buyer.id,
      reviewText,
      rating,
    });

    await interaction.deleteReply();
  }
});

client.login(TOKEN);
