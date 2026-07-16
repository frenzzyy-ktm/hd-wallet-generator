require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const { generateWallets } = require("./wallet");

/* ===============================
   EXPRESS SERVER (ANTI SLEEP)
================================ */
const express = require("express");
const app = express();

app.get("/", (req, res) => {
  res.send("Bot is running..");
});

/* ===============================
   TELEGRAM BOT
================================ */
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("TELEGRAM_BOT_TOKEN not set");
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: { autoStart: false } });
const sessions = {};
const PORT = process.env.PORT || 3000;

function formatError(error) {
  if (!(error instanceof Error)) return String(error);

  const messages = [`${error.name}: ${error.message}`];
  let cause = error.cause;

  while (cause instanceof Error) {
    messages.push(`${cause.name}: ${cause.message}`);
    cause = cause.cause;
  }

  return messages.join(" <- ");
}

const server = app.listen(PORT, () => {
  console.log("Web server running on port", PORT);
});

server.on("error", (error) => {
  console.error("Web server failed", error);
  bot.stopPolling().catch((pollingError) => {
    console.error("Failed to stop Telegram polling:", formatError(pollingError));
  });
  process.exitCode = 1;
});

bot.on("polling_error", (error) => {
  console.error("Telegram polling failed:", formatError(error));
});

bot.on("error", (error) => {
  console.error("Telegram bot failed:", formatError(error));
  bot.stopPolling({ cancel: true }).catch((pollingError) => {
    console.error("Failed to stop Telegram polling:", formatError(pollingError));
  });
  if (server.listening) server.close();
  process.exitCode = 1;
});

async function handleStart(msg) {
  await bot.sendMessage(msg.chat.id, "Masukkan seed phrase (12 / 24 kata):");
  sessions[msg.chat.id] = { step: "seed" };
}

async function handleMessage(msg) {
  const chatId = msg.chat.id;
  if (!sessions[chatId]) return;

  if (typeof msg.text !== "string") {
    await bot.sendMessage(chatId, "Kirim jawaban dalam bentuk teks.");
    return;
  }

  if (msg.text.startsWith("/")) return;

  const session = sessions[chatId];

  if (session.step === "seed") {
    const seed = msg.text.trim();
    await bot.sendMessage(chatId, "Mau generate berapa wallet? (max 100)");
    session.seed = seed;
    session.step = "count";
    return;
  }

  if (session.step === "count") {
    const count = Number(msg.text);
    if (!Number.isInteger(count) || count <= 0 || count > 100) {
      await bot.sendMessage(chatId, "Masukkan angka yang valid (1–100)");
      return;
    }
    await bot.sendMessage(chatId, "Tampilkan private key? (on / off)");
    session.count = count;
    session.step = "pk";
    return;
  }

  if (session.step === "pk") {
    const opt = msg.text.toLowerCase();
    if (!["on", "off"].includes(opt)) {
      await bot.sendMessage(chatId, "Ketik: on atau off");
      return;
    }

    const showPK = opt === "on";
    const wallets = generateWallets(session.seed, session.count);

    for (const w of wallets) {
      let message =
        `Index ${w.index}\nAddress:\n\`${w.address}\``;

      if (showPK) {
        message += `\n\nPk:\n||${w.privateKey}||`;
      }

      await bot.sendMessage(chatId, message, {
        parse_mode: "MarkdownV2"
      });
      await new Promise(r => setTimeout(r, 250));
    }

    delete sessions[chatId];
  }
}

async function handleBotError(chatId, error) {
  console.error(`Failed to handle message for chat ${chatId}:`, formatError(error));
  delete sessions[chatId];

  try {
    await bot.sendMessage(
      chatId,
      "Terjadi kesalahan saat memproses permintaan. Mulai lagi dengan /start."
    );
  } catch (notificationError) {
    console.error(`Failed to notify chat ${chatId}:`, formatError(notificationError));
  }
}

bot.onText(/\/start/, (msg) => {
  handleStart(msg).catch((error) => handleBotError(msg.chat.id, error));
});

bot.on("message", (msg) => {
  handleMessage(msg).catch((error) => handleBotError(msg.chat.id, error));
});

bot.startPolling().catch((error) => {
  console.error("Failed to start Telegram polling:", formatError(error));
  if (server.listening) server.close();
  process.exitCode = 1;
});
