// Lumi's guides: a short walk through each feature. The island plays them (island.js), and Settings lists them.
// Each step can open a panel first (`panel`), ring one control (`spot`, a CSS selector) and light up the island or
// the mic (`body`). Text is plain: [[...]] becomes a key cap, and {hotkey} your shortcut.
// Guides only play when you ask for one (and the first-run tour). The ids are also listed in lumi/api.py (GUIDES).
window.LUMI_GUIDES = [
    {
        id: 'start', title: 'Getting started', blurb: 'The island, Lumi and your shortcut, in four steps',
        steps: [
            { panel: 'idle', body: 'highlight-island', text: "Hi, I'm {name}. Click the island any time to see your PC at a glance." },
            { panel: 'idle', body: 'show-mic', text: 'Hover over me and press the mic to talk to me, or click me to type.' },
            { panel: 'idle', text: 'Press [[{hotkey}]] anywhere to open apps, start focus, or ask me something.' },
            { panel: 'idle', text: "Right-click the island for Settings. Forgot something? Every guide is under Guides in that menu, or type \"guide\" after [[{hotkey}]]." }
        ]
    },
    {
        id: 'ask', title: 'Asking Lumi', blurb: 'Typing, talking, and what Lumi can do for you',
        steps: [
            { panel: 'chat', spot: '#chat-input', text: 'Type a question here and press [[Enter]]. I answer here, and I remember the last few things we talked about.' },
            { panel: 'chat', spot: '#chat-input', text: 'I can also do things: "start a 25 minute focus", "add milk to my note", "open Spotify", "turn the volume down".' },
            { panel: 'idle', body: 'show-mic', text: 'Rather talk? Hover over me and press the mic, then just speak. Settings has my voice under "AI and voice".' },
            { panel: 'idle', text: 'Press [[Esc]] to stop me in the middle of an answer.' }
        ]
    },
    {
        id: 'command', title: 'The command bar', blurb: 'One shortcut for apps, focus, notes, agents and questions',
        steps: [
            { panel: 'command', spot: '#cmd-input', text: 'This is the command bar. It opens with [[{hotkey}]] from anywhere. Type an app\'s name and press [[Enter]] to open it.' },
            { panel: 'command', spot: '#cmd-input', text: 'Shortcuts: "focus 45" starts a timer, "note call mum" adds to your note, "next" skips the song.' },
            { panel: 'command', spot: '#cmd-mic', text: 'Rather say it? Press the mic and speak. Typing "talk" does the same.' },
            { panel: 'command', spot: '#cmd-input', text: '"remind 20m stretch" or "remind at 15:30 call mum" sets a reminder, and "reminders" lists them so you can cancel one.' },
            { panel: 'command', spot: '#cmd-input', text: '"claude fix the login bug" or "codex ..." hands a task to a coding agent. A question goes to me, and anything else can be searched on the web.' },
            { panel: 'command', spot: '#cmd-input', text: 'Type "guide" here whenever you want one of these tours again.' }
        ]
    },
    {
        id: 'dashboard', title: 'Your PC at a glance', blurb: 'Today, and your own shortcuts',
        steps: [
            { panel: 'dashboard', spot: '#dash-now', text: 'Click the island to see this: how long you have focused today, or the time left.' },
            { panel: 'dashboard', spot: '#dash-tools', text: 'These round buttons are your shortcuts. You choose which ones sit here.' },
            { panel: 'dashboard', spot: '#btn-more', text: 'And this opens the toolbox, with everything else.' }
        ]
    },
    {
        id: 'tools', title: 'The toolbox', blurb: 'Every tool in one place, and choosing your shortcuts',
        steps: [
            { panel: 'tools', spot: '#tb-grid', text: 'Everything I can do, in four rows: your time, things to keep, asking me, and your PC.' },
            { panel: 'tools', spot: '#tb-choose', text: 'Press this, then pick up to four tools to keep on the dashboard.' },
            { panel: 'controls', spot: '#ct-volume', text: 'Controls has your volume, microphone and screen brightness, with memory, battery and network below.' },
            { panel: 'clips', text: 'Copies keeps the last pieces of text you copied. It is off until you turn it on, and nothing is saved to disk.' }
        ]
    },
    {
        id: 'alerts', title: 'Notifications', blurb: 'What came in, quiet time and snoozing',
        steps: [
            { panel: 'alerts', text: 'Reminders and finished agents are kept here. Turn on Windows notifications and other apps show up too.' },
            { panel: 'alerts', spot: '#al-quiet', text: 'Quiet holds everything back for an hour, except reminders. I also hold them while you focus, and tell you afterwards.' }
        ]
    },
    {
        id: 'focus', title: 'Focus sessions', blurb: 'Timers, breaks and your weekly summary',
        steps: [
            { panel: 'focus', spot: '#fp-chips', text: 'Pick how long you want to focus...' },
            { panel: 'focus', spot: '#fp-start', text: '...and start. The countdown stays on the island while you work, and I keep quiet.' },
            { panel: 'focus', spot: '#fp-break', text: 'When it ends I suggest a short break. You can take one any time here too.' },
            { panel: 'focus', spot: '#fp-today', text: 'Your focus time adds up here. Type "summary" in the command bar for your week.' }
        ]
    },
    {
        id: 'notes', title: 'Your quick note', blurb: 'A scratch pad that saves as you type',
        steps: [
            { panel: 'notes', spot: '#notes-area', text: 'Your quick note. It saves as you type, and it stays on this PC.' },
            { panel: 'notes', spot: '#notes-area', text: 'Add to it from anywhere: "note buy bread" in the command bar, or ask me "add bread to my note".' }
        ]
    },
    {
        id: 'music', title: 'Music', blurb: 'What\'s playing, and controlling it',
        steps: [
            { panel: 'music', spot: '#btn-play', text: 'Whatever is playing (Spotify, a browser tab, any player) shows here. Play, pause and skip from the island.' },
            { panel: 'idle', body: 'highlight-island', text: 'Scroll over the island to change the volume. Ask me "what\'s playing?" or say "next song".' }
        ]
    },
    {
        id: 'agents', title: 'Coding agents', blurb: 'Run Claude Code or Codex, follow them, and reply',
        steps: [
            { panel: 'agents', spot: '#ag-pick', text: 'Pick Claude Code or Codex ([[Ctrl+1]] / [[Ctrl+2]]). The panel shows that agent\'s sessions, and a blue dot means one is working.' },
            { panel: 'agents', spot: '#ag-edits', text: 'Enter (or the blue arrow) runs it read only: the agent may only look. "Run with edits" lets it change files, and the first time in a folder I ask you to confirm.' },
            { panel: 'agents', spot: '#ag-folder', text: 'Choose the folder it works in, then type a task below and press [[Enter]].' },
            { panel: 'agents', spot: '#ag-nodes', text: 'Each step it takes appears here. Click an answer to read all of it.' },
            { panel: 'agents', spot: '#ag-input', text: 'When it finishes, type to reply in the same chat, or press "New chat" to start fresh. "Show where it\'s saved" finds the chat on your PC.' },
            { panel: 'agents', text: 'Sessions you run yourself in Claude Code or the Codex app show up here too, so you can follow them from the island.' }
        ]
    },
    {
        id: 'play', title: 'Play with Lumi', blurb: 'Petting, giggles and squishes, your friendship, and naming your Lumi',
        steps: [
            { panel: 'idle', react: 'happy', text: 'I like to play! Rub your pointer back and forth over me to pet me.' },
            { panel: 'idle', react: 'giggle', text: 'Double-click me for a giggle. A single click opens our chat.' },
            { panel: 'idle', react: 'success', text: 'Press and hold to squish me, then let go and watch.' },
            { panel: 'idle', react: 'dizzy', text: 'Drag the island quickly from side to side... and I get dizzy.' },
            { panel: 'idle', react: 'celebrate', text: 'Playing, chatting and focusing together makes us closer, and I learn new moves and get things to wear. Being away never costs you anything.' },
            { panel: 'idle', settings: 'lumi', text: 'I\'ve opened Settings: give me a name, pick my personality and see how close we are.' }
        ]
    },
    {
        id: 'looks', title: 'Lumi\'s looks and sounds', blurb: 'Skins, colours, seasonal looks and sound effects',
        steps: [
            { panel: 'idle', text: 'I come in different skins and colours. They live in Settings, under "Lumi".' },
            { panel: 'idle', settings: true, text: 'I\'ve opened Settings for you. Turn on seasonal looks for a new Christmas outfit each day, and sounds if you\'d like little effects.' }
        ]
    },
    {
        id: 'menu', title: 'The menu', blurb: 'Settings, hiding the island, and these guides',
        steps: [
            { panel: 'menu', spot: '#menu-settings', text: 'Right-click the island for this menu. Settings has everything you can change.' },
            { panel: 'menu', spot: '#menu-hide', text: 'Hide 1 hour tucks the island away. It also hides by itself in full-screen apps.' },
            { panel: 'menu', spot: '#menu-guides', text: 'And Guides brings back any of these tours.' }
        ]
    }
];
