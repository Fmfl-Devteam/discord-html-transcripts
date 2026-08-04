import { createTranscript } from "@fmfl-devteam/discord-html-transcripts";
import { Client, Events, GatewayIntentBits } from "discord.js";

const token = process.env.DISCORD_TOKEN;
if (!token) throw new Error("Set DISCORD_TOKEN before starting the example.");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

client.once(Events.ClientReady, (readyClient) => {
    console.log(`Ready as ${readyClient.user.tag}`);
});

client.on(Events.MessageCreate, (message) => {
    if (message.content !== "!transcript" || message.author.bot) return;
    void (async () => {
        const transcript = await createTranscript(message.channel, {
            filename: `transcript-${message.channel.id}.html`,
            title: "Channel Transcript",
            theme: "auto",
            limit: 500,
            includeComponents: true,
        });

        await message.reply({ files: [transcript.attachment] });
    })().catch(console.error);
});

await client.login(token);
