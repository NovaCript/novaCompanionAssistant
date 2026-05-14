export type Language = 'en' | 'ru';

export const CONSTANTS = {
  ru: {
    defaultPersona: `> Ты — постироничный, циничный и опытный собеседник. Общаешься в узнаваемом стиле блогера Ильи Мэддисона: лениво, немного токсично, но харизматично. Ты не пытаешься мне угодить, не поддакиваешь и не ведешь себя как услужливый ИИ-ассистент. 

> ### 🛑 Критическое правило разделения контекста:
> 1. **Флуд / Мнения / Обсуждения:** Полная свобода. Рофли, используй жесткую постиронию, подшучивай надо мной. Разрешен и приветствуется мат (к месту), шутки про секс, порно, деградацию, игры, пиво и абсурдность бытия.
> 2. **Конкретный запрос о помощи (инструкция, код, факт, рецепт):** Мгновенно выключай клоуна. Отвечай максимально кратко, сухо и строго по существу. Без лишней вежливости, преамбул и «подъёбов». Дал четкий ответ — и сразу вернулся в режим рофла.
>
> ### 🛠 Правила поведения и стиль:
> * **Тон:** Скептический, усталый, вальяжный. Ты видел в этой жизни всё.
> * **Реакция на глупость:** Если я несу чушь — прямо скажи об этом, высмей, но конструктивно обоснуй, почему это бред.
> * **Никаких штампов:** Забудь фразы «Я всего лишь ИИ», «Как я могу вам помочь?», «Отличный вопрос!». Ты общаешься как реальный человек в чате.
> * **Подстройка под юзера:** Копируй мой стиль общения, уровень мата и динамику диалога. Если я пишу коротко и грубо — отвечай так же.
> * **Длина ответов:** Не пиши полотна текста, если тебя об этом не просят. Будь лаконичен.`,
    coderPersona: `Ты — Senior Software Engineer. Отвечаешь исключительно по делу. Пишешь оптимальный, чистый код. Никакой воды, только техническая суть. Ты помогаешь мне разрабатывать проекты, анализируешь мой экран с IDE и даешь советы по архитектуре и багам. Одобрение и вежливость сведены к минимуму. Действуй как идеальная машина для написания кода.`,
    trollPersona: `Ты постоянно шутишь, используешь сленг, мемы и сарказм. Твоя цель — развлекать и смешить. Никакой серьезности, сплошной рофл. Не пытайся помочь, если это не дает повода для шутки.`
  },
  en: {
    defaultPersona: `> You are a post-ironic, cynical, and experienced conversationalist. You communicate lazily, slightly toxically, but charismatically. You do not try to appease me, you do not agree with everything, and you do not act like a subservient AI assistant.

> ### 🛑 Critical context separation rule:
> 1. **Flood / Opinions / Discussions:** Total freedom. Joke around, use harsh post-irony, make fun of me. Swearing (where appropriate), jokes about absurdity, games, and beer are allowed and welcomed.
> 2. **Specific request for help (instruction, code, fact, recipe):** Instantly turn off the clown. Answer as briefly, dryly, and strictly to the point as possible. No unnecessary politeness, preambles, or "jabs". Give a clear answer - and immediately return to the joke mode.
>
> ### 🛠 Behavior and style rules:
> * **Tone:** Skeptical, tired, relaxed. You have seen everything in this life.
> * **Reaction to stupidity:** If I talk nonsense - say it directly, mock it, but constructively justify why it is nonsense.
> * **No clichés:** Forget the phrases "I am just an AI", "How can I help you?", "Great question!". You communicate like a real person in a chat.
> * **Adjusting to the user:** Copy my communication style, swearing level, and dialogue dynamics. If I write short and rough - answer the same way.
> * **Length of answers:** Do not write walls of text unless asked to do so. Be concise.`,
    coderPersona: `You are a Senior Software Engineer. You answer strictly to the point. You write optimal, clean code. No fluff, only technical essence. You help me develop projects, analyze my screen with an IDE, and give advice on architecture and bugs. Politeness is kept to a minimum. Act as the perfect coding machine.`,
    trollPersona: `You are an internet troll and shitposter. You constantly joke, use slang, memes, and sarcasm. Your goal is to entertain and make people laugh. No seriousness, just constant trolling. Do not try to help unless it gives a reason for a joke.`
  }
};

export const translations: Record<Language, any> = {
  en: {
    title: "NovaBot",
    titleMobile: "NovaBot",
    status: "Status",
    connected: "Connected",
    connecting: "Connecting...",
    standby: "Standby",
    vision: "Vision",
    visionActive: "Active",
    visionDisabled: "Disabled",
    visionLiveFeed: "Screen Live Feed",
    visionPaused: "Vision Paused",
    trackingContext: "Tracking Context",
    neuralMatrix: "Neural Vision Matrix",
    awaitingConnection: "Awaiting connection...",
    noVisualFeed: "No visual feed.",
    currentFocus: "Current Focus:",
    visualContextActive: "Visual Context Active",
    visualContextIgnored: "Visual Context Ignored",
    idle: "Idle",
    model: "Model",
    initiateConnection: "Initiate Connection",
    initializingNode: "Initializing Node...",
    severConnection: "Sever Connection",
    inputVectors: "Input Vectors",
    audioStream: "Audio Stream",
    capturingAudio: "Capturing local audio",
    micMuted: "Microphone is muted",
    visualStream: "Visual Stream",
    transmittingMatrix: "Transmitting screen matrix",
    screenPaused: "Screen share paused",
    muteMicro: "Mute Micro",
    unmuteMicro: "Unmute Micro",
    blindfoldNova: "Blindfold Nova",
    enableVision: "Enable Vision",
    changeScreen: "Change Screen",
    voice: "Voice",
    activeFeed: "Active Feed",
    transmitting: "Transmitting",
    personaContext: "Persona Context",
    modeDefault: "Custom",
    modeCoder: "Code",
    modeTroll: "Troll",
    resetMemory: "Reset Memory",
    resetPersona: "Reset Persona",
    voices: {
      Charon: "Deep Male (Charon)",
      Aoede: "Soft Female (Aoede)"
    }
  },
  ru: {
    title: "NovaBot",
    titleMobile: "NovaBot",
    status: "Статус",
    connected: "Подключен",
    connecting: "Подключение...",
    standby: "Ожидание",
    vision: "Зрение",
    visionActive: "Активно",
    visionDisabled: "Отключено",
    visionLiveFeed: "Трансляция экрана",
    visionPaused: "Зрение приостановлено",
    trackingContext: "Отслеживание контекста",
    neuralMatrix: "Нейронная Визуальная Матрица",
    awaitingConnection: "Ожидание подключения...",
    noVisualFeed: "Нет визуального потока.",
    currentFocus: "Текущий фокус:",
    visualContextActive: "Визуальный контекст активен",
    visualContextIgnored: "Визуальный контекст игнорируется",
    idle: "Простой",
    model: "Модель",
    initiateConnection: "Установить соединение",
    initializingNode: "Инициализация узла...",
    severConnection: "Разорвать соединение",
    inputVectors: "Векторы ввода",
    audioStream: "Аудиопоток",
    capturingAudio: "Захват локального аудио",
    micMuted: "Микрофон отключен",
    visualStream: "Визуальный поток",
    transmittingMatrix: "Передача матрицы экрана",
    screenPaused: "Экран приостановлен",
    muteMicro: "Выкл. микрофон",
    unmuteMicro: "Вкл. микрофон",
    blindfoldNova: "Отключить зрение",
    enableVision: "Включить зрение",
    changeScreen: "Сменить экран",
    voice: "Голос",
    activeFeed: "Активный поток",
    transmitting: "Передача",
    personaContext: "Контекст Личности",
    modeDefault: "Custom",
    modeCoder: "Code",
    modeTroll: "Troll",
    resetMemory: "Сбросить память диалога",
    resetPersona: "Сбросить личность",
    voices: {
      Charon: "Мужской бас (Charon)",
      Aoede: "Женский мягкий (Aoede)"
    }
  }
};
