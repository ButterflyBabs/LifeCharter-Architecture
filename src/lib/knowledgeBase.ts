// LifeCharter knowledge base — the comprehensive Q&A behind the Help page and
// the Travel Partner "Ask" widget. This is the single source of truth for how
// every feature works. Update it whenever a feature ships or changes (last full
// refresh: Oct 4 2026). As new features ship, add their Q&A here (and clients can
// add their own entries via the Help page, stored in the qa_entries table).
export interface KbEntry {
  id: string;
  category: string;
  question: string;
  answer: string;
  keywords: string[];
  // Optional pictures shown under the answer (files in /public); each opens full size on click.
  images?: { src: string; alt: string; caption?: string }[];
}

export const KB_CATEGORIES: string[] = [
  "Getting Started",
  "Daily Rhythm",
  "Business Alignment",
  "Planning",
  "Forecasting",
  "Sales",
  "Finance",
  "Operations",
  "Content & Social",
  "Growth & Reviews",
  "AI & Automation",
  "Calendar & Connections",
  "Integrations",
  "Account & Settings",
];

export const KNOWLEDGE_BASE: KbEntry[] = [
  // ---- Getting Started ----
  {
    id: "gs-what-is",
    category: "Getting Started",
    question: "What is LifeCharter Command Suite?",
    answer:
      "LifeCharter is your business command center. It brings your daily execution (Morning Brief, Daily Compass, tasks, quick wins), your strategy (Business Plan, Marketing Plan, 12 business dimensions), your numbers (the full Finance suite), your operations (8 operational pillars), and your growth engine (reviews, follow-ups, content) into one place — with an AI guide woven throughout.",
    keywords: ["what", "lifecharter", "overview", "about", "suite", "command"],
  },
  {
    id: "gs-travel-partner",
    category: "Getting Started",
    question: "What is the Travel Partner widget?",
    answer:
      "Travel Partner is the button and window docked in the corner of every page; your AI assistant is who you talk to inside it (the same assistant as on Executive Home, named by you under Settings → AI Assistant). Once you name your assistant, the button wears that name and the first tab reads Ask followed by the name; the window itself is still Travel Partner. Drag the button from anywhere on it to move it, open or collapsed, and press Reset in the open window to send it back to the bottom right. Travel Partner is your always-available guide. It walks you through setting up LifeCharter step by step, tracks your progress, and — in the Ask tab, which is named after your assistant, it is the same full assistant as on Executive Home: a text box that grows as you type, a microphone and read-aloud button, your past conversations, and the Approve cards for anything it prepares. The Help & setup tab answers questions about how anything in the app works. It checks this knowledge base first and only suggests contacting support if it genuinely can't answer.",
    keywords: ["travel partner", "widget", "guide", "help", "assistant"],
  },
  {
    id: "gs-where-start",
    category: "Getting Started",
    question: "Where should I start?",
    answer:
      "Start with your Domain Assessment (Assessments) to establish a baseline across your 12 business dimensions. Then create your Business Plan and Marketing Plan. From there, set up Sales, Finance, and Operations. The Travel Partner widget lays this out as a guided journey with time estimates.",
    keywords: ["start", "begin", "first", "onboarding", "setup", "getting started"],
  },

  {
    id: "gs-journey-maps",
    category: "Getting Started",
    question: "What does the whole client journey look like, from first hello to life after day 30?",
    answer:
      "Four one-page maps show it. Gold dots are what you do, teal dots are what the Suite does automatically, and ivory dots are what the team does. The first two maps show how you join: the Executive Consultation route (a conversation about your business, then a signed agreement and your account) and the self-serve Starter route (pay, sign first, and your account opens as soon as the agreement is signed). Either way, you then book a 30-minute Welcome Call with Babs and are invited to the next New Client Launch Call. The third map shows your first 30 days inside the Suite, and the fourth shows life after day 30 with the Command Suite and executive coaching working together. Click any picture to open it full size.",
    keywords: ["journey", "map", "first 30 days", "after day 30", "welcome call", "launch call", "starter", "executive consultation", "sign", "account opens", "overview", "graphic"],
    images: [
      { src: "/journeys/executive-consultation.jpg", alt: "Executive Consultation Journey: nine steps from finding us, registering and the free MasterClass, through the consultation call, signing and paying, to your account opening and your Welcome Call.", caption: "1. Executive Consultation Journey" },
      { src: "/journeys/self-serve-starter.jpg", alt: "Self-Serve Starter Journey: eight steps from arriving on the Get Started page, paying and signing first, to your account opening, your Welcome Call, the Launch Call and starting setup.", caption: "2. Self-Serve Starter Journey" },
      { src: "/journeys/first-30-days.jpg", alt: "Inside the Suite, your first 30 days: day one, the Starter Guide, your foundation, live calls, the Launch Call, support, check-ins and keep growing.", caption: "3. Inside the Suite: Your First 30 Days" },
      { src: "/journeys/life-after-day-30.jpg", alt: "Life After Day 30: executive coaching live, everyday use, growing and running your business, your AI assistant, your progress, your team and plan, and how we stay with you.", caption: "4. Life After Day 30" },
    ],
  },

  // ---- Daily Rhythm ----
  {
    id: "dr-morning-brief",
    category: "Daily Rhythm",
    question: "What is the Morning Brief?",
    answer:
      "The Morning Brief is your daily launchpad. It greets you by time of day, shows your next meeting (which advances through the day as meetings pass, and shows an 'all done' state once they're over), your top focus tasks for today, anything carried over from earlier, and your Quick Wins. It's designed to be the first page you open each morning.",
    keywords: ["morning brief", "brief", "next meeting", "daily", "today", "focus"],
  },
  {
    id: "dr-daily-compass",
    category: "Daily Rhythm",
    question: "What is the Daily Compass?",
    answer:
      "The Daily Compass is your daily execution hub. It shows AI insights from your business bot grounded in your 12 dimensions and 8 operational pillars, your priority tasks, your Quick Wins (fully editable and AI-assisted), and today's activity, with Scripts & Templates, the Content Calendar and Sales Activities a click away. It's where you turn strategy into action each day.",
    keywords: ["daily compass", "compass", "insights", "execution", "priorities"],
  },
  {
    id: "dr-quick-wins",
    category: "Daily Rhythm",
    question: "How do Quick Wins work?",
    answer:
      "Quick Wins are small, high-leverage actions you can do today. You get 10 to choose from. Six of them send a ready-made email (testimonial request, share a client's win, reconnect with a past client, follow up an open proposal, ask for a referral, thank a referral partner): tap Send, pick the person from your contacts, read the email, change anything you like, fill in any [bracketed] parts, and send. Change the words so it sounds like you, and press Save this as my wording to make every future email of that kind start from your own words (Go back to the starting wording undoes it). It is always signed with your own name, and it goes out from your own email setup (Contacts → Email sending), and the Quick Win is added to today as done, logged on Sales Activities and on that person's timeline, so it counts toward your day's activity and your health score. If you have not set up sending yet, press Copy, send it from your own email, then press I sent it myself to log it. The other four simply create a real task for today when you click them. You can edit each win's wording manually or with AI ('Polish with AI'), delete ones that don't fit, and generate brand-new AI suggestions tailored to your weakest business areas. They appear on both the Daily Compass (full manage mode) and the Morning Brief (quick tap-to-add).",
    keywords: ["quick wins", "quick win", "quickwins", "actions", "tasks", "ai suggest", "10"],
  },
  {
    id: "dr-notifications",
    category: "Daily Rhythm",
    question: "What do the notifications (the bell) show?",
    answer:
      "The bell in the top navigation is a live feed of things that need your attention: expenses that still need categorizing, operational pillars that score in the Survival phase, tasks that are overdue, follow-ups that are ready, and deadline reminders — a timed task shows up as 'Due in 20 min' (or 'Starts in 20 min') once it's inside your reminder window. The bell refreshes every minute. Click any notification to jump to the relevant page, mark items read, dismiss them, or mark all read. You can also get deadline reminders by email — choose how far ahead and turn email on or off in Settings → Profile → Task reminders.",
    keywords: ["notifications", "bell", "alerts", "unread", "top nav", "reminder", "reminders", "due soon"],
  },
  {
    id: "dr-projects",
    category: "Daily Rhythm",
    question: "What is the Projects page and how do I start a project?",
    answer:
      "Projects (Daily Operations → Projects) group your tasks into the things you are building: a launch, a challenge, a client, a program. A project's tasks are ordinary tasks, so they also appear on your Tasks board and nothing is entered twice. Press New project and start blank, or from a ready-made plan: MasterClass (promotion, registration, the event, the replay and follow-up), MasterClass (repeating, four weeks) for one you run again and again (reset from the last session, two weeks of filling the room, the event, two weeks of follow-up), Monthly event (repeating) for a workshop, incubator or open evening you hold every month (reset, three weeks of filling the room, the event, three weeks of follow-up with one offer a week), or the 21-Day Challenge, which is Command Shift (the build, the launch, the three weeks and the wrap-up with an offer). Pick the date to plan around (the MasterClass day, or Day 1 of the challenge) and every task is dated for you; change any date afterwards. You can also ask your AI assistant: 'set up a 21-Day Challenge starting January 11'. It shows you a preview first and you press Approve. To put your project cards in your own order, drag a card by the grip (the six dots at its bottom right), or press the up and down arrows beside it to move it one place at a time; the order is saved to your account.",
    keywords: ["projects", "project management", "new project", "reorder projects", "rearrange cards", "drag project", "template", "masterclass template", "21 day challenge", "command shift", "launch plan", "group tasks"],
  },
  {
    id: "dr-project-import",
    category: "Daily Rhythm",
    question: "Can I bring a project in from Notion, ClickUp, Asana, Trello or another tool?",
    answer:
      "Yes. On the Projects page press Import a project. Export the project from your other tool (the screen shows the steps for Notion, ClickUp, Asana, Trello, Monday.com, Todoist, Jira, Airtable, Google Sheets and Excel), then upload the file: a CSV, a Trello JSON file, a Markdown checklist or a zip (Notion exports a zip, and you can upload it as it is). You can also paste copied spreadsheet cells or a plain list with one task per line. The Suite recognises the tool, matches each column to the task name, status, priority, start and due dates, who it is assigned to, notes, labels and section, and shows you the first tasks as they will arrive before anything is saved. You can change any match. Sections can become milestones on the timeline, the task status or just a note. Statuses are matched to Backlog, Today, In progress, Waiting and Done, and you can choose where each of your own status words goes. People named on tasks are matched to your team by name or email; anyone else is kept as a note on the task. The import creates a new project and never changes your existing projects or tasks. It works for up to 2,000 tasks and 5 MB at a time.",
    keywords: ["import project", "import projects", "notion", "clickup", "asana", "trello", "monday", "todoist", "jira", "airtable", "csv", "import tasks", "bring in project", "move from notion", "move from clickup", "project management software"],
  },
  {
    id: "dr-project-views",
    category: "Daily Rhythm",
    question: "How do the Board, List and Timeline views work in a project?",
    answer:
      "Open a project and choose a view. Board: your tasks as cards in columns (To do, Today, In progress, Waiting, Done), like a pipeline. Drag a card to another column, or up and down inside one; click a card to edit its name, notes, stage, priority, start and due dates and who it is assigned to. List: every task in one table, soonest first, with a stage menu in each row and a box to add tasks. Timeline: a Gantt chart with a bar for each task from its start to its due date, diamonds for milestones and a line for today; click a bar to edit the task. Details & sharing: the goal, status, dates, owner, notes, milestones and who the project is shared with. To change a milestone, open Details & sharing: click its name and type (it saves when you press Enter or click away), pick a new date in the date box beside it, tick the box when it is reached, or press the x to remove it. The progress bar at the top counts done tasks.",
    keywords: ["board", "gantt", "timeline", "list view", "drag and drop", "kanban", "cards", "milestones", "project progress"],
  },
  {
    id: "dr-project-share",
    category: "Daily Rhythm",
    question: "Can I share a project with a client or a contractor?",
    answer:
      "Yes. In a project, open Details & sharing, add their name, choose Client or Contractor and press Create link. Copy the link and send it yourself; nothing is emailed for you, and they need no account. A client sees the project, its progress, the milestones and only the tasks you mark 'Show this task to the clients and contractors' (open a card to tick it); they cannot change anything. A contractor sees the same and can also move the tasks assigned to them (assign a task to a contractor from the card). Remove the person any time and their link stops working. Your team members work inside the project as usual: assign them tasks from the card, and what they can open follows their role and feature access.",
    keywords: ["share project", "client link", "contractor", "guest", "invite", "private link", "team", "assign", "view only"],
  },
  {
    id: "dr-tasks",
    category: "Daily Rhythm",
    question: "How do tasks work?",
    answer:
      "Tasks flow through statuses: backlog, today, in progress, waiting, and done. You can add them manually (from the dashboard, the Tasks page, or the + quick-add button), and many parts of the app create them for you — Quick Wins, the follow-up engine, and the tax module. A task can carry a due date and an optional time of day, and can be tagged to any of your 12 business dimensions. Your tasks are private to your own account. For things that repeat, use Recurring tasks in the Priority Tasks card on the dashboard.",
    keywords: ["tasks", "todo", "task list", "due", "status", "priority tasks", "private"],
  },

  // ---- Business Alignment ----
  {
    id: "ba-12-dimensions",
    category: "Business Alignment",
    question: "What are the 12 business dimensions?",
    answer:
      "The 12 dimensions are the full picture of business health: Marketing, Sales, Operations, Finance, Team, Systems, Leadership, Vision, Product, Client Experience, Legal, and Sustainability. Your scores come from your completed assessments and feed your overall alignment score and your AI insights.",
    keywords: ["12 dimensions", "dimensions", "business dimensions", "alignment", "domains", "scores"],
  },
  {
    id: "ba-assessment",
    category: "Business Alignment",
    question: "How does the Domain Assessment work?",
    answer:
      "The assessment rates each of your 12 dimensions to establish a baseline. Scores come only from completed assessments (there's no manual-slider fallback), so your numbers reflect real reflection. Your overall score maps to a business phase: Survival, Growth, Expansion, or Legacy.",
    keywords: ["assessment", "domain assessment", "baseline", "score", "phase", "survival growth"],
  },
  {
    id: "ba-phases",
    category: "Business Alignment",
    question: "What do the business phases mean?",
    answer:
      "Your overall alignment score places you in a phase: Survival (0-40) is about stabilizing the fundamentals, Growth (41-60) about building momentum, Expansion (61-80) about scaling what works, and Legacy (81-100) about lasting impact. The phase shapes the guidance you get. The same four phases and cutoffs describe each of your 12 domains and your Quick Pulse result, so there is only one scale to learn: a domain at 72 is in Expansion, just like an overall score of 72.",
    keywords: ["phase", "survival", "growth", "expansion", "legacy", "stage"],
  },

  // ---- Planning ----
  {
    id: "pl-print-plan",
    category: "Planning",
    question: "How do I print or share my business plan marketing plan or sales plan (PDF or Word) for a funder, partner or agency?",
    answer:
      "Open Alignment & Systems > Business Plan (or Marketing Plan, or Sales Plan; for the Forecast Plan, open Forecasting and scroll to Print / Share at the bottom) and choose the Print / Share tab. It unlocks when EVERY section of that plan is marked Complete (open a section on the Build tab and press Mark section complete; the tab shows which ones are left). Then: (1) pick who it is for: a funding request, a partnership proposal, or a general copy; (2) add your business name, your name and, if you like, the recipient and organization; (3) say what you are asking for or proposing and press Write the cover letter (your assistant drafts it from your plan, and you can edit every word; leave it blank and a simple letter is made for you); (4) choose what goes in: a financial overview made from your own numbers (your revenue targets, and your year-to-date results and forecast once you have entered income) and, as appendices, your Marketing, Sales and Forecast plans (each is offered once all of its sections are complete). The Marketing Plan and Sales Plan versions are the same flow without the financial overview and appendices (those belong to the business plan). Then download a PDF to send, or a Word file you can keep editing. The file has a branded cover, your cover letter, contents with page numbers, every section in order, and a footer on each page. It is built from your plan as it is right now, so download a fresh copy after you change anything.",
    keywords: ["print business plan", "business plan pdf", "word document", "funding request", "grant", "investor", "partnership proposal", "share my plan", "attach plan", "cover letter", "export plan", "download plan", "print share"],
  },
  {
    id: "pl-business-plan",
    category: "Planning",
    question: "What goes in the Business Plan?",
    answer:
      "The Business Plan is a guided, sectioned builder: Vision/Mission/Values, What You Offer, Target Market, Revenue Model, and 12-Month Goals form the foundational baseline, plus optional depth (positioning, operations, team, risks). AI drafts each section from your assessments and your answers. It's the strategic anchor the rest of the app references, and it feeds your business-health score.",
    keywords: ["business plan", "vision", "goals", "strategy", "priorities", "sections", "baseline"],
  },
  {
    id: "pl-marketing-plan",
    category: "Planning",
    question: "What is the Marketing Plan for?",
    answer:
      "The Marketing Plan is a guided builder covering your ideal client, positioning and core message, core offer/promise, and channels (baseline), plus content strategy, brand voice, and metrics. AI drafts each section from your assessments so your content, sales, and outreach all point the same direction.",
    keywords: ["marketing plan", "positioning", "ideal client", "messaging", "brand", "channels"],
  },

  // ---- Sales ----
  {
    id: "sa-pipeline",
    category: "Sales",
    question: "How does the Sales pipeline work?",
    answer:
      "The Sales section holds your pipeline, your offers, and your sales process. You track prospects through stages, manage the offers you present, and turn interest into committed clients. Sales activity feeds into your overall business health.",
    keywords: ["sales", "pipeline", "offers", "prospects", "deals", "sales process"],
  },
  {
    id: "sa-follow-up",
    category: "Sales",
    question: "How does the follow-up engine work?",
    answer:
      "The follow-up engine keeps relationships warm. Contacts and tasks can carry a follow-up schedule; when a follow-up comes due, it surfaces in your notifications and Daily Compass so you reach out at the right moment. It works hand-in-hand with your Contacts (Clients & Sales → Contacts).",
    keywords: ["follow up", "follow-up", "followup", "engine", "reach out", "contacts", "cadence"],
  },
  {
    id: "sa-contacts-crm",
    category: "Sales",
    question: "What are Contacts and Forms, and how do I edit a contact?",
    answer:
      "Contacts (Clients & Sales → Contacts) is your own CRM: everyone who fills in one of your forms, books a call or is added by hand, with tags and a timeline of every touch. Click someone to open their record, then Edit to change their name, email, phone, company, title, website, address, birthday, social profiles (Instagram, Facebook, LinkedIn and YouTube, as a link or @handle; each opens in one click) and relationship (Client, Coach, Affiliate, Partner and so on, or your own). Under “Add or remove fields” you can add your own fields, like Referred by, and they appear on every contact. Tags show as buttons: click the x to remove one, type to add one, or click a tag to see everyone who has it. Tag history lists every tag added or removed, when, and where it came from (a form, a booking, an import or a person). Calls attended and Purchases show, newest first with dates, every call they attended (completed bookings and, for LifeCharter, MasterClass attendance from Zoom) and everything they bought (checkout purchases, Website Build orders and deals won in your Pipeline, with amounts); use + Add to log a call or a purchase the Suite didn't see, such as a coaching call or a sale made elsewhere. Schedule a follow-up on any contact: pick the day, say what it's about, and (if you like) click “Draft the email with AI” to have your assistant write it; or press “Write the email myself”. Edit it, then press Send now to email the contact straight away from your connected Gmail or Microsoft 365, or Schedule follow-up. A scheduled follow-up becomes a task, and on its day the draft is waiting in Daily Compass with Review and Send (nothing goes out until you press Send). Wherever you add a person (Contacts, a campaign, a deal, a sales activity, the Invite Tracker), the Suite suggests people already in your Contacts as you type, so you never add anyone twice. Forms gives you a hosted sign-up link (or a plain HTML form for your website) that saves people as contacts, tags them and can start a campaign; you can set the button text and a thank-you message, and you get an email for each sign-up. One-time emails to everyone with a tag are in Campaigns & Broadcasts. Only your account sees your contacts.",
    keywords: ["contacts", "crm", "forms", "edit contact", "custom fields", "address", "relationship", "tag history", "tags", "leads", "sign up form"],
  },
  {
    id: "sa-contact-emails",
    category: "Sales",
    question: "Why can I see my emails with a contact on their record?",
    answer:
      "Open a contact in Contacts and the Emails section lists every email with them, newest first: mail you've sent and received in your connected Microsoft 365 mailbox (including Sent). Google accounts connect for sending and calendar only, so Gmail messages are not listed here, plus the campaign and broadcast emails the Suite sent them. It checks your mailboxes each time you open someone, or click Refresh emails; click an email to read it in full. Only the account owner sees emails from their own mailboxes. Team members see just the Suite's emails. To start, connect a mailbox in Settings → Integrations.",
    keywords: ["contact emails", "email history", "gmail", "outlook", "microsoft 365", "sent mail", "contact record", "inbox"],
  },
  {
    id: "sa-contacts-import",
    category: "Sales",
    question: "How do I import or export my contacts?",
    answer:
      "Open Contacts and click Import contacts. Export your list from Gmail/Google Contacts, Outlook, iPhone/iCloud, Excel or your old CRM (GoHighLevel, Mailchimp, Kajabi and others) as a CSV or vCard (.vcf) file and drop it in, or paste cells from a spreadsheet. Check how each column is matched, look over the preview, and confirm these people have agreed to hear from you; up to 5,000 contacts per import. Everyone gets an \"imported\" tag, people already in your contacts are merged (never duplicated), unsubscribes stay in place, and importing never emails anyone or starts a sequence. Export contacts downloads your whole list as a CSV.",
    keywords: ["import", "export", "upload", "csv", "vcard", "vcf", "spreadsheet", "gmail", "outlook", "iphone", "mailchimp", "gohighlevel", "move contacts", "contacts"],
  },
  {
    id: "gs-executive-home-layout",
    category: "Getting Started",
    question: "Can I rearrange the cards on Executive Home?",
    answer:
      "Yes. Hover over a card and drag it by the grip in its top-right corner to where you want it. Every card moves on its own: the coaching calls, Your Morning Brief, Today's Schedule, First 30 Days, Pipeline, The Collective, Financial Pulse, Priority Tasks, your inbox and the AI Assistant. You can also drop a card into an empty space, and the cards fill the gaps. Your layout is remembered in that browser. Today's Schedule shows today; use its arrows to look at future days. In the Recurring column of Priority Tasks, click a task's name to edit or delete it.",
    keywords: ["executive home", "rearrange", "drag", "layout", "cards", "move card", "dashboard"],
  },
  {
    id: "sa-tag-library",
    category: "Sales",
    question: "Where can I see all my tags and what each one means?",
    answer:
      "Open Tag Library (Clients & Sales → Tag Library). It lists every tag in your account, grouped by family, with how many people carry each one (click the number to see them in Contacts), what adds it (a form, a calendar, a pipeline stage, a broadcast, an invite list, or the Suite itself), and a note you can type to record what the tag means. Rename changes a tag on everyone who has it. Retire takes it off everyone; nobody is removed from Contacts, and the page warns you when something is still adding that tag.",
    keywords: ["tags", "tag library", "all tags", "rename tag", "retire tag", "remove tag", "what does this tag mean", "tag list"],
  },
  {
    id: "sa-dm-pipeline",
    category: "Sales",
    question: "How do I track DMs and other outreach, and can I have more than one pipeline?",
    answer:
      "Use Outreach Pipelines (Clients & Sales → Outreach Pipelines). Every card shows where the conversation is happening as a coloured label (Instagram, Facebook, LinkedIn, Email or Text) with a matching stripe down its left edge; the filter buttons above the board count the people on each platform, and anyone linked to Contacts is tagged from-instagram, from-facebook, from-linkedin and so on, so you can filter Contacts by it too. On LinkedIn, if you aren't connected yet, send a connection request first and drag the card to Connect request sent: waiting; when they accept, send your first message. To put someone on a different pipeline, press Move to another pipeline on their card (or open the card and use the same link), or drag their card up onto that pipeline's tab, then choose the stage to start them in and press Move them. Their notes, DMs sent, link and score go with them, and their tags follow. Cards can also move by themselves: if a pipeline has stages named for it (Registered, Attended, No-show, Consultation booked), a person's card moves there when the Suite sees it happen, as long as the card has their email or is linked to their contact. A card only moves forward and never leaves a closed stage. You can have as many pipelines as you like, one per campaign or audience: click New pipeline, name it, give it a short tag, and start from DM outreach stages or three simple ones. Under Stages & settings you can rename, add, remove and reorder stages, set each stage's follow-up days, give each stage its own tag, and mark a stage Booked (it adds the person to your Sales Pipeline) or Closed. Add people with Add a person (it suggests people already in Contacts; an email adds them to Contacts), or from a DM script in Scripts & Templates with Add to DM Pipeline. Drag a card to its next stage: its follow-up date sets itself and becomes a task, and the person's contact record swaps the old stage tag for the new one, so their tags always show where they are. Their contact record also lists every pipeline they're in and their stage. Instagram, Facebook and LinkedIn don't let any app read the DMs you send, so you log each person as you message them. Cards turn gold on their follow-up day and red when overdue, and you can filter by Instagram, Facebook, LinkedIn, Email or Text. To send a DM, use the Choose a DM to send menu on a card. It lists your saved scripts, with the card's platform first. Pick one and the message opens in its own small window, with the person's name, the next session date and their personal link filled in. Anything it can't know stays in [brackets] for you to fill in. When someone writes back, paste their reply into What they wrote back and press Fill in the brackets: your assistant fills in only the brackets and leaves every other word as you wrote it. With no reply it uses the notes on their card, it leaves a bracket alone when it does not have enough to go on, and links, dates, times and prices are always left for you. The reply you paste is not saved. Press Copy message, use Open their profile to jump to the platform, paste, then press I sent it: the DM is logged on the card's Notes and the contact's timeline, counted on Sales Activities, and the card moves to the stage you choose (the first message in a series moves to DM sent, an invite to Invited). Not yet closes the window with nothing logged. The DM scripts & templates button at the top right opens your library. Above the cards, a counter for each platform (for example LinkedIn 3 / 25) shows how many DMs you've sent there in the last 24 hours against a daily limit, so you stay under the platforms' own limits. Every I sent it adds one. The bar turns gold when you're close and red at the limit, with the time the next slot opens, and the DM window warns you too. Click the number on the right to set your own limit for that platform; it starts at 25. In the message window you can also customize each message with your assistant: press Make it warmer, Make it shorter, Mention something personal from my notes, End with a question or Sound more like me, or type what to change. It uses what it knows about you and what the card says about that person, never invents details about them, and shows you the new text to read before you copy it. Back to the original puts the script back. To find someone, use the search box above the board: it searches names, handles, emails and notes, the platform buttons narrow it to Instagram, Facebook or LinkedIn, and the stage menu shows just one stage. If the same person is on another of your pipelines, it lists them under Also on your other pipelines; click one to open that pipeline. Clear search puts everything back. The bar at the top counts, for each platform, your NEW first-time DMs against your daily limit (for example 12 / 25) and shows your follow-up DMs to people you have already messaged next to it, both for the last 24 hours. A card shows how many DMs it has had, and the send window tells you whether the message will be new or a follow-up before you press I sent it. To get people onto the board faster, press Add people faster above the board. There you can switch on Add LinkedIn connection requests from my inbox (it reads only LinkedIn invitation emails in a connected Microsoft 365 inbox, adds each new request as a card with their profile link and a reminder for today, and never touches your LinkedIn; you accept on LinkedIn, then send your first message from the card). The same switch also reads LinkedIn's “accepted your invitation” emails: when one arrives, that person's card moves from Connect request sent: waiting to Connected: send the invite by itself (LinkedIn does not always send these emails, so the They accepted: move to Connected button on the card stays). You can also drag the Add to my pipeline button to your bookmarks bar: on anyone's LinkedIn, Instagram or Facebook profile, click it and the Add card window opens with their name and profile link filled in. Automatically accepting requests or sending messages on LinkedIn is not offered, because it breaks LinkedIn's rules and can get an account restricted. Choose a DM to send lists the scripts for the card's platform first, in pipeline order, with the one for the column the card is in suggested at the top. Name your scripts with the step number (for example LinkedIn 2 · Invite) and a series called Nurture 1, Nurture 2 and so on is sent in order, five messages over 30 days. If the pipeline's personal link goes to one of your own event pages, a person who registers through their own link moves to Registered by themselves. A column with a lot of people draws the first 150 cards with a button to show more; the number at the top of the column is always the full count, and every duplicate check looks at everyone on the pipeline. Under Stages & settings you can also fill in New people to add each workday (for example 10). A bar at the top of that pipeline then shows how many people you added today and this week against it, counted in the account owner's time zone. To take someone off a pipeline, press Remove from pipeline at the bottom of their card and confirm; they stay in Contacts.",
    keywords: ["dm", "dms", "direct message", "instagram", "facebook", "linkedin", "dm pipeline", "outreach", "follow up", "prospecting", "social selling"],
  },
  {
    id: "sa-outreach-paste-list",
    category: "Sales",
    question: "How do I get a list of people from Facebook, a group or a spreadsheet into my Outreach Pipeline?",
    answer:
      "Facebook, LinkedIn and Instagram do not let anyone export a group or follower list, so you add people from what you can see. Two ways: (1) One at a time: in Outreach Pipelines open Add people faster, drag the Add to my pipeline button to your bookmarks bar, then click it on a person's profile and save the card. (2) A list: in Outreach Pipelines open Add people faster and use Paste a list. Type or paste one person per line (their name, then optionally their profile link and a line about them, such as the line under their name), choose the platform, and press Add to my pipeline. Up to 100 at a time; anyone already on the board is skipped. There is a spreadsheet template to download (Name, Profile link, Headline, Group). To rank a list before you message anyone, use Audience Qualifier: upload or paste the same sheet, and the highest-fit people can be sent to the pipeline. Do not use bulk scraper tools on Facebook: they break Facebook's rules and can get the account restricted. WhatsApp is also a platform on cards, so conversations there can be tracked the same way.",
    keywords: ["facebook", "facebook group", "group members", "import", "paste a list", "list", "spreadsheet", "csv", "bulk", "add many", "add people", "whatsapp", "outreach pipeline", "export members"],
  },
  {
    id: "sa-outreach-upload-list",
    category: "Sales",
    question: "How do I upload an email list to my Outreach Pipeline, and see all my outreach in one place?",
    answer:
      "In Clients & Sales, Outreach Pipelines, open Add people faster and use Upload a list (.csv). Your spreadsheet needs a header row: First name, Last name, Email, Company, Title, Location, Profile link (any of them; a name plus an email or a profile link is enough). You see a preview first, then each person becomes a card in the first stage of the pipeline you have open, with their own personal link. Set where personal links go under Stages & settings. Up to 2,000 people a file. Duplicates, bad addresses and anyone unsubscribed or marked Do Not Contact are left out, and nobody is added to your marketing contacts by an upload. For cold email, make a separate pipeline: New pipeline, then Cold email stages (To email, Email 1 sent, Emails 2 and 3 sent, Replied, Invited, Registered, Attended, Consultation booked, Client, Asked to stop or bounced). The Suite does not send cold email itself. Send it from a separate cold-email tool and domain, because bulk unsolicited email can damage the reputation of the address your confirmations and reminders use, and the law requires a real postal address, an honest sender and a working unsubscribe (get advice for anyone outside the US). Download this pipeline with personal links to use as merge fields, and download the do-not-email list to load into the tool. When the tool reports results, use Update from your cold-email tool: paste the addresses and say Email 1 sent, Emails 2 and 3 sent, They replied, Asked to stop or Bounced, and their cards move forward on every pipeline they are on (anyone who asked to stop is also marked Do Not Contact). At the top of the page, All outreach, every pipeline shows where everyone is right now by channel (LinkedIn, Facebook, Email and so on) and by pipeline.",
    keywords: ["upload", "csv", "email list", "cold email", "cold outreach", "bulk", "import list", "spreadsheet", "outreach pipeline", "personal link", "all outreach", "overview", "suppression", "do not email", "update from cold email tool"],
  },
  {
    id: "sa-meta-lead-ads",
    category: "Sales",
    question: "How do I send leads from my Facebook or Instagram lead ads into the Suite?",
    answer:
      "Open Marketing → Meta Lead Ads. The page gives you your own private address and step-by-step instructions for setting up a free Make account (make.com) that watches your Meta lead form and sends each new lead to that address the moment it arrives. Each person is saved in Contacts with the tags lead-meta-ad and the ad's own tag, and gets a card in the pipeline you pick on the page (choose Contacts only to skip the card). Meta's own test leads are logged and ignored, so you can test as often as you like. The Latest leads list shows every lead and whether it was saved. If Make is ever down, download your leads from Meta's Leads Center and upload the file on the same page. Keep your address private, because anyone who has it can add contacts to your account.",
    keywords: ["meta", "facebook lead ads", "instagram lead ads", "lead form", "make", "make.com", "zapier", "instant form", "ad leads", "webhook"],
  },
  {
    id: "sa-linkedin-lead-forms",
    category: "Sales",
    question: "How do I send leads from my LinkedIn lead forms into the Suite?",
    answer:
      "Open Marketing → Meta Lead Ads and scroll to LinkedIn lead forms. It shows a second private address (it uses the same private key as your Facebook address) and the steps for a free Make account (make.com): pick LinkedIn Lead Gen Forms as the trigger, then an HTTP request that posts each new response to that address with the person's email, first name, last name and the form's name. Each person is saved in Contacts with the tags lead-linkedin-form and the form's own tag, and gets a LinkedIn card in the pipeline you pick on the same page (choose Contacts only to skip the card). They show in Latest leads with the source LinkedIn. This is only for LinkedIn lead forms: LinkedIn doesn't let the Suite read or answer your LinkedIn messages. Add &dry=1 to the address to test it without adding anyone.",
    keywords: ["linkedin", "linkedin lead form", "lead gen form", "linkedin leads", "make", "make.com", "zapier", "lead form", "webhook", "linkedin ads"],
  },
  {
    id: "sa-meta-ads-report",
    category: "Sales",
    question: "How do I see whether my Meta (Facebook and Instagram) ads are worth the money, and which ads to keep, pause or stop?",
    answer:
      "Open Marketing → Meta Lead Ads. The Weekly report at the top is built from the file you export from Ads Manager: open Ads Manager, click the Ads tab (not Campaigns), set the date range (for example Last 7 days), choose Columns: Performance and clicks, press the download arrow, Export table data, .csv, then choose that file under Add this week's numbers. The report shows each ad's spend, how many times it was seen, link clicks, leads and cost per lead; a verdict for each ad (Give it more, Keep going, Watch, Pause or Stop) with the reason in plain words, for example that an ad spent twice your target with no leads, or that Meta is barely showing it; what the same spending would cost and bring in over a week, a month and a quarter if the cost per lead stays the same; a warning when your pace would pass the monthly limit you set; and, for an event you hold on a schedule (such as a MasterClass every other Thursday), the sign-ups for each event counted on their own: the count starts again at zero at 7 PM Mountain on event day, so you can see, for example, the Nov 5 event at 0 of 30 the moment the Oct 22 event ends, with a table of every event and a running total for each calendar month. It also shows, from your own contacts, how many of those leads registered, showed up, booked and became clients, with the ad spend for each step. It also checks that every lead Meta counted actually reached the Suite. Below it, thirteen Guided questions help you decide your next step: what you want the ads to do, your sign-up goal for each event, the date of your event and how often you hold it, what a new client is worth to you, how many sign-ups become clients (the Suite works out your break-even and suggests a target), your daily budget and monthly limit, whether the right people are signing up, how fast you follow up and which ad you think speaks best. Your answers change the verdicts and add notes under What your answers say. The Suite does not connect to Meta to pull the numbers itself yet, so add the export each week; every Monday at 8 AM Mountain you get a reminder that the report is ready, or to add the new export. Pausing or stopping an ad is done in Ads Manager.",
    keywords: ["meta ads", "facebook ads", "instagram ads", "ad report", "weekly report", "cost per lead", "cpl", "ad spend", "pause ad", "stop ad", "ads manager", "export", "projected spend", "guided questions", "roas", "worth", "is my ad working"],
  },
  {
    id: "sa-prospect-qualifier",
    category: "Sales",
    question: "How do I find out whether a prospect is a good fit before I message them (Prospect Qualifier and Ideal Client Profiles)?",
    answer:
      "Open Clients & Sales → Prospect Qualifier. Start with your profiles: describe who you serve, what you help them do, your signature offer, their core problem, what they already have, what is missing and your red flags, and reword the four levels (such as Beginner or 2 Levels Behind) so they describe people in your business, marking which level is your ideal client. Keep one Ideal Client Profile for each offer. To score one person, pick a profile, paste their profile page text (the Suite cannot open LinkedIn, Instagram or Facebook links, because those platforms block it) and press Qualify: you get a fit (yes, borderline or no), their level, the gap, a warm DM angle and a priority (High, Medium, Low or Skip) with what to do next. If the score is wrong, open Not right? under the result: add what you know about the person that is not on the profile (a referral, a stated need) and any more of their profile, and press Score again with this, or press High, Medium, Low or Skip to set the priority yourself (no AI request, and no new DM is written). When you add someone to a pipeline, the Start in / move to choice lets you pick the stage instead of where their priority would put them, and moves someone who is already on that pipeline. You can do the same from any pipeline card: open the card and use its Qualify section. To score a whole list, use Score a whole list: upload a spreadsheet (CSV or Excel) or paste cells, check the rows, and the Suite ranks everyone from the data in your list, then adds the people you select to a pipeline (High to To reach out, Medium and Low to Nurture). It warns you when someone is already on a pipeline, and nobody goes on the same pipeline twice; to move someone who is already on it, tick them, pick the step under Start in / move to and press the button, and their card moves there (with no step picked they stay where they are). Find anyone, at the top of the Audience Qualifier tab, lists everyone in your Suite, scored or not (scored lists, pipeline people and every contact), 25 to a screen with a See more button; search by name, email or profile link, or pick Scored from and to dates to see every profile you ran through the Qualifier in that period (newest first, See more for the rest); every row shows the date they were scored and each pipeline they are on with the step their card is in right now, tick people and add them to a pipeline or move them to another step, take someone off a pipeline with Remove from pipeline next to its name, or tick them and press Score again against a different Ideal Client Profile (they land in a new scored list, ready to add to that profile's pipeline). Scoring uses your own AI key from AI Assistant, about a penny per 100 people for a list.",
    keywords: ["qualifier", "prospect qualifier", "ideal client", "ideal client profile", "icp", "qualify a prospect", "score a list", "audience qualifier", "fit", "priority", "warm dm"],
  },
  {
    id: "st-glossary",
    category: "Getting Started",
    question: "What do the dotted underlines mean, and where is the Glossary?",
    answer:
      "A word with a dotted underline is one of our own terms, such as Travel Partner, Hope Seat, True North, BURIED or Domain Scores. Hover over it (or tap it on a phone or iPad) and a one-line meaning pops up; move away and it disappears. The full Glossary is in the left menu under Getting Started → Glossary. It lists the Command Suite's own words plus the business, sales and marketing terms the app uses, alphabetically from A to Z with a letter bar to jump to any letter and a search box. Each term has a coloured button for its type (Command Suite, Business, Sales or Marketing; press it to show only that type) and, where it helps, buttons showing which pages of the app you will see the word on.",
    keywords: ["glossary", "definition", "what does this mean", "term", "dotted underline", "hope seat", "travel partner", "true north", "buried", "domain scores", "icp"],
  },
  {
    id: "ai-voice",
    category: "AI & Automation",
    question: "Can I talk to my AI Assistant, and have it talk back?",
    answer:
      "Yes. In the AI Assistant box (on Executive Home, or the floating assistant on any page) there are two buttons beside the ask box. Tap the microphone, speak, and what you say appears in the box. It keeps listening through pauses until you tap the microphone again, and it adds to anything already in the box, so you can reread it, tap the microphone again to add more, and press Enter to send. Tap the speaker button to have replies read aloud: with the speaker on, a spoken question is sent when you pause and the answer is read back to you, so it works like a conversation. Tap the square while it is speaking to stop. This uses your browser's own voice tools (Chrome, Edge and Safari), so it costs nothing extra and uses no AI key. The first time, your browser asks to use your microphone: choose Allow. If you do not see the buttons, your browser does not support voice, and typing still works.",
    keywords: ["voice", "talk", "speak", "microphone", "mic", "read aloud", "spoken", "dictate", "listen", "audio", "speech"],
  },
  {
    id: "st-vault",
    category: "Getting Started",
    question: "Where can I keep my logins and passwords, and is it private?",
    answer:
      "Settings → Logins & Passwords is a private place for your own logins and passwords. Open it with your Suite password (it stays open for 15 minutes, or until you press Lock now). Press Add a login, then fill in the name, type, web address, login, password (the Make one button creates a strong random password), a secret (such as a security answer or PIN), whether two-step sign-in (2FA) is on and which kind, a recovery email or phone, recovery codes and notes. Adding, changing or deleting an entry asks for your Suite password every time. The list is a table you can sort by clicking any column heading (name, type, login, web address, 2FA, recovery, when the password changed, when it was added, when it was last shown) and filter by type or 2FA. Each login has Show (the password, secret, recovery codes and notes appear for 20 seconds, then hide), Copy password, Edit and Delete. Passwords, secrets, recovery codes and notes are stored encrypted (so they cannot be sorted or searched). They are never shown in the list, and are never given to your AI Assistant or shown in emails or support tools. Each person has their own vault: your team members cannot open yours. Recent activity shows when things were opened, shown or changed. Please do not store bank card numbers or government ID numbers here. If you forget your Suite password, choose Forgot or set your password on the sign-in page; your vault is still there after you choose a new one.",
    keywords: ["password", "passwords", "logins", "login vault", "password manager", "store passwords", "credentials", "vault", "save my passwords", "private", "encrypted"],
  },
  {
    id: "st-assessment-other-device",
    category: "Getting Started",
    question: "Can I start an assessment on one device and finish it on another?",
    answer:
      "Yes. Your Brain, Soul and Profit answers are saved to your account as you go, so when you open an assessment on another computer, phone or browser, the answers you already gave come back. Answers on the device you are using are kept as they are, and the saved ones fill in any questions that are still empty there. If a save ever fails, the answers you gave earlier are not erased. Next to the save icon at the top of each assessment you will see where your answers are: Saved to your account (the Suite has them), Saving, Saved on this device (only this browser has them so far) or Not saved to your account yet. If a save fails, a notice tells you so, your answers stay on the device, and the Suite keeps trying by itself (again when your internet is back, when you return to the tab, and as you close the page). Keep the page open until it says Saved to your account.",
    keywords: ["another device", "different device", "switch devices", "phone", "computer", "browser", "save progress", "lost answers", "assessment saved", "continue later", "come back"],
  },
  {
    id: "st-assessment-saved-progress-bar",
    category: "Getting Started",
    question: "I saved my AI's answers but the progress bar did not move. Do I have to click through them?",
    answer:
      "No. When you press Save on the answers from your AI (for example Save 50 answers), they go into your assessment at once and are saved to your account. The progress bars now count answered questions, so they jump forward as soon as you save: the header shows how many questions you have answered out of the total, and the section bar shows that section's answers. You only need Next if you want to read or change an answer. To be sure they are safe, look beside the save icon at the top: it should say Saved to your account.",
    keywords: ["progress bar", "bar did not move", "bar not moving", "save answers", "save 50 answers", "fill this section with my ai", "ai answers", "click through", "next button", "answered", "assessment progress", "saved to your account"],
  },
  {
    id: "st-brain-more-businesses-streams",
    category: "Getting Started",
    question: "I run more than one business or have several revenue streams. How do I answer the Brain assessment?",
    answer:
      "Answer the stage question for the business you are working on in this Suite, then use the question right after it to give the stage of each of your other businesses. In section 2 (Business Model) the eight revenue stream questions describe your first stream. At the end of them, 'How many separate revenue streams does the business have?' lets you choose up to five; the Suite then adds the same eight questions for each further stream, right after that question. If you have more than five, describe your five biggest. Your answers save as you go and you can come back and add streams later.",
    keywords: ["multiple businesses", "more than one business", "several businesses", "revenue streams", "more than one revenue stream", "brain assessment", "stage", "business stage", "add another stream", "multiple offers"],
  },
  {
    id: "st-assessment-answers-matter",
    category: "Getting Started",
    question: "Why should I answer the assessment questions so thoroughly?",
    answer:
      "Your three assessments (Brain, Soul and Profit) are the base and foundation your Command Suite supports you from. Your scores, your plans, the guidance your assistant gives and the priorities on your Daily Compass all begin with what you tell it, so the more completely and honestly you answer, the better help it can be in guiding you toward fulfillment, success and, in time, legacy. A few things help: take your time (there is no clock and your answers save as you go), answer for the business you have today rather than the one you hope to have, use your own words wherever there is room, and do not skip the hard questions, because they are often where the biggest opportunities are. You can come back and add detail at any time.",
    keywords: ["assessment", "assessments", "answers", "thorough", "why answer", "how detailed", "brain assessment", "soul assessment", "profit assessment", "foundation", "complete", "skip", "better guidance", "accuracy"],
  },
  {
    id: "st-next-chapter-call",
    category: "Getting Started",
    question: "What is the Next Chapter Call, and how do I book it?",
    answer:
      "Once you have finished all three assessments (Brain, Soul and Profit), you get an email inviting you to your Next Chapter Call: a 30-minute one-on-one with Babs. She reads your results first, and the call goes through what they show, where your business has the most room to move, and what to do first. Book it from the button in that email, or go to https://lccommandsuite.com/book/next-chapter-call and pick a time that suits you. If no time fits, reply to the email and we will find one.",
    keywords: ["next chapter call", "book a call", "call with babs", "one on one", "1:1", "kickoff", "after assessments", "results call", "book", "schedule call"],
  },
  {
    id: "st-who-opened-account",
    category: "Getting Started",
    question: "Can LifeCharter support see my account, and how do I know when they have?",
    answer:
      "To help with a support request, LifeCharter support may open your account in a read-only view. In that view nothing can be changed, sent or deleted, and your inbox, calendar, connected accounts, logins vault and billing details stay closed. Each time this happens is recorded and shown to you: open Settings and scroll to 'Who has opened my account' to see the dates.",
    keywords: ["who has opened my account", "support access", "support can see", "read-only", "view as client", "privacy", "access log", "who can see my account", "opened my account"],
  },
  {
    id: "st-forgot-password",
    category: "Getting Started",
    question: "How do I set or reset my password, and what if it says there is no account for my email?",
    answer:
      "On the sign-in page choose 'Forgot or set your password', enter your email and press Send my link. The email arrives within a minute or two from community@lccommandsuite.com (check Other, Promotions and Spam), and the link works once and lasts 24 hours. If the page says it couldn't find an account with that email address, check the spelling first, and try the address you used when you signed up or the one your account email was sent to. If it still isn't found, write to support@lccommandsuite.com and we will check which address your account is under. To limit abuse, the page allows a few tries every 15 minutes, so if it asks you to wait, wait a few minutes and try again.",
    keywords: ["forgot password", "reset password", "set password", "no account", "couldn't find an account", "email not found", "not registered", "sign in", "log in", "login help", "password link", "password email"],
  },
  {
    id: "gr-affiliates",
    category: "Growth",
    question: "How do affiliates work in the Suite?",
    answer:
      "Clients & Sales → Affiliates has four parts. Recruiting is a pipeline for people you'd like as affiliates; drag someone to Active affiliate and they're added to My affiliates with their own link. My affiliates gives each affiliate a tracked link (lccommandsuite.com/r/their-code) that counts clicks and remembers the visitor for 365 days: sign-ups on your Suite forms and event pages and bookings on your Suite calendars are credited to them, and so are later purchases through your Suite checkout. Commission is set per product on the Commission rates tab (separate from the list on My affiliates), where you can also add one of your own programs or offerings with its price and %; it can be changed for any one affiliate on their page; sales you make elsewhere can be added by hand. Mark commissions paid and they're recorded as an Affiliate Commissions expense in Finance. Each affiliate has a private dashboard link to send them, with a monthly report (clicks, people referred, sales by product, commissions owed and paid) they can download as a spreadsheet; you see the same report on their page. Give an affiliate one link per product (on their page, Product links): each has its own code, its own landing page, its own commission % if you want one, and its own line in their report, and you can set a link to earn on every credited payment (every monthly payment too, each one counted once) or on the implementation fee only (later monthly payments earn nothing). Every product link lasts 365 days; the end date shows next to it, you and the affiliate are emailed 30 days before it ends, and Renew 365 days adds another year (people already credited to the affiliate keep their credit; an ended link just stops crediting new sign-ups). Set \"Pay this many days after the payment\" on an affiliate (30, for example) and each sale shows a payable date, Ready to pay once that day arrives, so a refund window passes before you pay. If the customer is refunded in full before that date and the sale isn't paid, the sale is marked Void on its own and shows the reason. A refund after you have paid, a part refund, or a refund after the hold has ended is never changed for you: the sale shows \"Refund to review\" with a note, and you press Done once you have decided. Programs I promote keeps your own affiliate links and codes (Amazon and others) in one place; earnings you mark paid are added to Finance as Affiliate Income. Every new client account starts with a ready-made affiliate record that has seven product links already set up; set the commission % on each link you want to use. When someone buys through your own connected Stripe and they are already in your Contacts, each payment is credited to the affiliate who referred them automatically (a sale with no commission rate waits in Review). If you're an affiliate yourself (for LifeCharter, for example), My partnerships shows your seven LifeCharter product links (copy any of them), a space to add additional programs of your own with your own link or code, and your monthly report, right inside the app.",
    keywords: ["affiliate", "affiliates", "referral", "referral link", "commission", "partner", "partnership", "amazon associates", "payout", "monthly report"],
  },
  {
    id: "gr-short-links",
    category: "Growth",
    question: "How do I shorten a link and track its clicks?",
    answer:
      "Marketing → Short Links. Click New short link, paste the real web address, and the Suite gives you a short one — lccommandsuite.com/l/ plus a code it picks for you, or one you choose yourself if that exact code is still free (codes are shared across every account, so it's first come, first served, same as affiliate codes). Add a title just for your own reference if you like. Share the short link anywhere — a bio, a slide, a text, a QR code — and every click is counted. Pencil edits where it points to or its title without changing the short code itself, so anything you've already shared keeps working. The power button turns a link off (visitors land on a \"not found\" page instead) without deleting it, and the trash can removes it for good. Click the chart icon on any link to see its last 30 days of clicks and where they came from (Instagram, Facebook, direct, and so on), or the QR icon for a scannable, downloadable code for that link. Your own address instead of lccommandsuite.com: open \"Your short-link domain\" at the top of the page, add a domain or subdomain you own (like go.yourbusiness.com), add the one DNS record it shows you at your domain provider, then click Check verification. Once it's verified, every short link (new and existing) automatically uses it — go.yourbusiness.com/code instead of lccommandsuite.com/l/code — and QR codes update to match.",
    keywords: ["short link", "short links", "link shortener", "shorten a link", "bitly", "short.io", "tracked link", "qr code", "bio link", "custom domain", "own domain", "branded link"],
  },
  {
    id: "gr-links-forms",
    category: "Growth",
    question: "Where do I find all my links and forms in one place?",
    answer:
      "Marketing → Links & Forms. It lists every address in your own account, read live so it never goes stale: the checkout and sales link on each offer (from Offers & Packages), every booking page (from Calendars), every form (from Campaigns & Broadcasts → Forms) and every short link (from Short Links, shown on your own short-link domain once it is verified). Each row has a Copy button and an Open button, and the search box finds a name or an address. A form or booking page that is switched off shows an Off tag. A section with nothing in it yet tells you where to create the first one. It fills in by itself as you create things; there is nothing to set up.",
    keywords: ["links", "forms", "links and forms", "all my links", "form link", "booking link", "checkout link", "where is my link", "copy link", "link directory"],
  },
  {
    id: "dm-reminders",
    category: "Daily Operations",
    question: "How do I set a reminder for a one-off thing, like a free trial that is about to renew?",
    answer:
      "Open Reminders in the left menu, just under Tasks. Type what you need to remember (for example, \"LinkedIn Premium free trial ends in 24 hours: renew or cancel before being charged\"), add notes if you like, and choose when: In 1 hour, In 3 hours, Tomorrow 9 am, In 24 hours, Next Monday 9 am, or pick any date and time. The reminder shows on the Reminders page, in the Reminders card on Executive Home and Daily Compass, and in the bell at the top right, and you get an email when it comes due. When it is due you can mark it done or snooze it for an hour, a day or a week. Reminders are for one-off things you must not forget; use Tasks for work you have to do. You can also add one from anywhere with the round + (Quick add) button at the top: choose New reminder. Or just ask your assistant: \"Remind me tomorrow at 9 to cancel the trial.\"",
    keywords: ["reminder", "reminders", "remind me", "free trial", "renew", "cancel", "one-off", "bell", "snooze", "deadline", "notification"],
  },
  {
    id: "op-sop-templates",
    category: "Operations",
    question: "Where are the ready-made SOP templates, and how do I make them mine?",
    answer:
      "Operations > Playbook & SOPs. Your account starts with a library of 50 ready-made SOP templates, each added as a draft so nothing is counted until you approve it. Open one to read it as a checklist: every step has a tick box, steps are grouped under section headers, and the first sentence of each step is bold. Press Edit to change the wording, add or remove steps, move a step up or down, or add your own section header (a line that starts with ##). Fill in the [bracketed placeholders] with your own details, then press Approve to put it in use. Use Make a copy to adapt one for a different situation, Start a fresh run to clear the ticks, and Template library at the top to add back any template you deleted. Your assistant can also draft a new SOP from a few notes, and it can work on the ones you have: in the editor press one of the buttons under Have your assistant work on this SOP (fit it to my business, fill in the placeholders it knows, add section headers, make it shorter, add what to prepare first) or type what to change, and read the result before you save. In the chat, ask it to add a template, add a step, or rewrite an SOP, and it prepares the change for your approval.",
    keywords: ["sop", "sops", "template", "templates", "playbook", "checklist", "procedure", "process", "standard operating procedure", "tick box", "section header"],
  },
  {
    id: "gs-assessment-lock",
    category: "Getting Started",
    question: "Why can I only open a few pages right now?",
    answer:
      "Until you finish your three assessments (Brain, Soul and Profit), your Command Suite shows only Set up Suite, the three assessments, Settings, Help and your Starter Guide. Your whole Suite is built from your answers, so it stays closed until they are in, which also keeps anything from being changed before your results exist. The moment the third assessment is finished, the rest opens by itself and you have full access to every feature. Saving some answers is not the same as finishing: press Complete at the end of each assessment. Your New Client Journey progress is seen by your coach, who can help if you get stuck.",
    keywords: ["locked", "can't open", "cannot open", "greyed out", "menu empty", "only setup", "unlock", "why is my menu short", "assessments first", "full access"],
  },
  {
    id: "cal-connection-alert",
    category: "Calendar & Connections",
    question: "How will I know if my calendar connection stops working?",
    answer:
      "The Suite checks every calendar connected to your booking pages (Google and Microsoft) every 30 minutes. If one stops working, for example because its sign-in expired or was withdrawn, a bell alert appears in the Suite and you are emailed the moment it is found, with a Reconnect this calendar button. Until it is reconnected your booking pages may show no open times, so reconnect it as soon as you can; it takes about a minute. You are reminded every 3 days while it stays broken, and the alert clears by itself once the calendar is reconnected. There is nothing to set up.",
    keywords: ["calendar disconnected", "calendar broken", "calendar not working", "no times", "booking page empty", "no open times", "reconnect calendar", "google calendar", "microsoft calendar", "calendar alert"],
  },
  {
    id: "sa-invite-tracker",
    category: "Sales",
    question: "How do I track who I invited to an event and who registered?",
    answer:
      "Marketing → Invite Tracker. Create an invite list for the event, give it an invite tag (like open-house-invite) and link it to the event's sign-up form. Everyone in Contacts with that tag is on the list, so you can invite people by tagging them in Contacts or on an import, or add them right on the page by name or email (it suggests people already in your Contacts) or by pasting a whole list. Build the invite itself as a campaign in Campaigns & Broadcasts (one email with a button to your sign-up form), then pick it under List settings → Invite campaign. Under Invite people, choose “Send them the invite email” (emails them the invite and records when it went out) or “I already invited them myself” (no email; marked Invite sent now). Keep the invite and the “you're in” confirmation as two separate campaigns: the confirmation should start only from the sign-up form. Registered fills in on its own, with the date and time, as soon as they sign up on the form. People who registered without the tag are shown underneath. Taking the tag off removes someone from the list, and you can download the list as a CSV.",
    keywords: ["invite", "invites", "invite tracker", "guest list", "rsvp", "registered", "event", "who registered"],
  },
  {
    id: "em-own-resend",
    category: "Sales",
    question: "Why do I connect my own Resend account to send email, and how?",
    answer:
      "Resend is the service that delivers your campaigns, broadcasts and booking emails. You use your own free Resend account so your sending is yours: it counts on your own plan, your own domain and your own reputation, never on anyone else's. To set it up, open Contacts → Email sending. Step 1: create a free account at resend.com, open API Keys, create a key with Full access (a key that can only send can't add your domain), and paste it into the Suite. It is stored encrypted and never shown again. Step 2: add your domain (a subdomain like mail.yourbusiness.com works well) and add the DNS records shown at your domain provider, then click Check verification. Step 3: fill in who your emails come from and your mailing address. Only the account owner can connect or change it. If you disconnect Resend, your domain is removed from your Resend account and the Suite stops emailing your contacts until you connect again. Emails the Suite itself sends you (password resets, support replies, reminders) are separate and not part of your plan. It is separate from the Google or Microsoft account you connect in Settings > Integrations, which only lets the Suite read your calendar and inbox and add events; sending to your contacts always goes through your own Resend account.",
    keywords: ["resend", "email sending", "api key", "domain", "dns", "verify", "connect resend", "sending domain", "deliverability", "full access"],
  },
  {
    id: "sa-sequences",
    category: "Sales",
    question: "How do Campaigns and Broadcasts work, and why won't my emails send yet?",
    answer:
      "Both lists are grouped under section headers by offer (for example a MasterClass or a challenge): type the offer name in the Offer box on a campaign or a broadcast and it moves under that header, with everything else for that offer. A broadcast can also leave people out: under 'Skip anyone still receiving', tick a campaign and anyone in the middle of it is skipped, so nobody gets a follow-up series and a new promotion at the same time; the recipient count updates as you tick. 'Skip anyone with these tags' does the same by tag: add a tag (for example the tag for people who attended the last session) and anyone carrying it is left out. A campaign has the same rule in its settings, 'Skip anyone tagged': people with that tag are never started on the campaign, and anyone who picks the tag up partway through is taken out. Campaigns & Broadcasts (Marketing) has two tabs. A campaign is a timed email series: day 0 goes right away, then each email on its day at the hour you pick, in each person's own time zone. People join from a form or a booking calendar, or you add them: open the campaign's People tab and search your contacts by name or email, or open a contact and use “Add to a campaign”. Anyone who unsubscribes is never emailed again. Each campaign's People tab shows who's in it, how many emails they've had, and Registered: the date and time they signed up on a form that starts the campaign or that its emails link to (or tick it yourself if they confirmed another way). Turn on “Email me when someone registers” to get an email whenever someone joins. To send one person an email again (they didn't get it, or deleted it), click the circular-arrow Resend button on their row, pick which email in the series, and click Send now; it goes to them right away, shows on their contact timeline, and the schedule won't send that email to them a second time. A broadcast is a one-time email to everyone with the tags you pick, plus anyone you add by name, sent now or at a time you schedule. Once a broadcast has gone out, open it and use “Resend to one person” to send that same email to anyone in your Contacts (including someone who joined after it went out), or click Resend next to an address it couldn't reach. Nobody who has unsubscribed can be resent to. Writing tips for campaign and broadcast emails: a line starting with ## is a heading, **words** are bold, lines starting with - are bullets, and [Button words](https://your-link) makes a named link. Use Send test to see it in your inbox first. Emails go out through your own Resend account and from your own domain, so first open Contacts → Email sending: (1) create a free Resend account at resend.com, make an API key with Full access and paste it in; (2) add a domain like mail.yourbusiness.com and add the DNS records it shows at your domain provider, then click Check verification; (3) fill in who your emails come from and your mailing address (the law requires it on marketing emails). Until then, campaigns and broadcasts can't be turned on.",
    keywords: ["campaigns", "broadcasts", "sequences", "email series", "drip", "nurture", "newsletter", "sending domain", "dns", "verify", "email sending", "mailing address"],
  },

  // ---- Finance ----
  {
    id: "fi-center",
    category: "Finance",
    question: "What's in the Finance Center?",
    answer:
      "The Finance Center is your money command center with seven sections: Financial Pulse (cash-flow dashboard), Income Tracker, Expense Manager, Tech Stack Optimizer, P&L / Financial Reports, Budget Planner, and Tax Preparation. An AI health assessment runs across the whole section to flag where things are out of line and suggest specific fixes.",
    keywords: ["finance", "finance center", "money", "financial", "sections"],
  },
  {
    id: "fi-connected",
    category: "Finance",
    question: "How do the Finance cards work together?",
    answer:
      "Everything you record lands in one ledger, and every Finance card reads it, so you enter something once. On the Finance Center each card shows a live line (income this month, spend against budget, bills due, budget left after bills, the tax set-aside, software spend), and every Finance page has a 'Connected to' strip that links to the cards it affects. Your Budget Planner counts bills that are still due this month, so each category shows what is spent, what is still due and what is left. Add forms suggest the categories you already use, so 'Software' and 'software' never split your reports. If you record an expense that matches a bill you track, you are offered a one-tap link so the bill moves to its next date and the same money isn't counted twice. Quick Capture and the Add window on Executive Home ask for the same details as the Finance pages. All amounts are entered in dollar format.",
    keywords: ["finance", "connected", "cards", "ledger", "budget", "bills", "categories", "quick capture", "double count", "match", "link bill", "dollar", "live"],
  },
  {
    id: "fi-pulse",
    category: "Finance",
    question: "What is the Financial Pulse?",
    answer:
      "The Financial Pulse has two faces. On your dashboard it's a card you can switch between Week, Month and Year: it shows your income so far, how that compares with the previous week/month/year, the percentage of your income goal reached, and bars for the period (days, weeks or months). The Finance Center's Financial Pulse page goes deeper: income, expenses and net for week-to-date, month-to-date and year-to-date, your budget status, and an AI-graded health score. Both pull live from your Finance Center ledger, and the periods follow your time zone. To add money in or out, use the Income and Expense buttons right on the dashboard card (a small window opens, you save, and the card updates), or click the card's title to open the full Financial Pulse page, which also has Add entry, Import and P&L.",
    keywords: ["financial pulse", "pulse", "cash flow", "dashboard", "mtd", "ytd", "health", "week", "month", "year", "goal"],
  },
  {
    id: "fi-recurring-expense",
    category: "Finance",
    question: "Can I record who an expense was paid to, and whether it repeats?",
    answer:
      "Yes. When you add an expense on the Financial Pulse page (or Finance > Expenses > Add expense), fill in Paid to with the vendor or person, then choose One-time or Recurring. For a recurring expense, pick how often (Weekly, Every 2 weeks, Monthly, Quarterly, Every 6 months or Yearly) and whether it Auto-renews or you renew it manually. Today's payment is recorded as an expense, and the next renewal is added to your Bills & cash calendar (Finance > Bills) so you can see what's coming. Auto-renewing items show as auto-renewing; manual ones show 'renew manually' and you press Paid when you renew them. Your recent entries show the vendor and a Recurring badge, and the CSV export includes Paid to, Payment type, How often and Renewal.",
    keywords: ["vendor", "paid to", "payee", "recurring", "one-time", "one time", "frequency", "auto-renew", "auto renew", "manual renew", "renewal", "subscription", "expense", "bills"],
  },
  {
    id: "fi-segments",
    category: "Finance",
    question: "Can I track income by business segment?",
    answer:
      "Yes. Income and expenses can be tagged to a business segment, so you can see which segments are the most profitable. The Finance Center breaks down profit by segment to show where your money is really coming from.",
    keywords: ["segment", "segments", "profitable", "business segment", "profit by segment"],
  },
  {
    id: "fi-budget",
    category: "Finance",
    question: "How flexible is the Budget Planner?",
    answer:
      "As minimal or as detailed as you want. Minimal mode is a single overall monthly budget (and optionally a monthly income target); detailed mode lets you set a budget per category. Budgets are monthly figures, and year-to-date budget is calculated from months elapsed.",
    keywords: ["budget", "budget planner", "minimal", "detailed", "categories", "monthly"],
  },
  {
    id: "fi-tax",
    category: "Finance",
    question: "How does Tax Preparation help with quarterly taxes?",
    answer:
      "The Tax module watches for uncategorized expenses and alerts you to categorize them first, so your estimate is accurate. Once expenses are clean, it calculates your estimated quarterly tax payment and adds a task to your list to pay it — with the proper amount. You'll always be cautioned about uncategorized expenses before it calculates, so you get the best possible assessment. Taxes you have already paid are kept out of your deductions, and your tax rate is saved to your account. 'Add quarterly payment' puts it on your task list and on your Bills calendar once, so your budget sees it coming.",
    keywords: ["tax", "taxes", "quarterly", "estimated", "uncategorized", "tax prep", "irs"],
  },
  {
    id: "fi-reports",
    category: "Finance",
    question: "Can I export financial reports?",
    answer:
      "Yes. You can export financial reports — weekly, monthly, quarterly, annual, or a custom date range — as CSV or PDF. P&L statements are available for month, quarter, and year. Choose the exact date range you want when you run a report.",
    keywords: ["export", "reports", "csv", "pdf", "p&l", "pnl", "date range", "weekly monthly"],
  },
  {
    id: "fi-techstack",
    category: "Finance",
    question: "What is the Tech Stack Optimizer?",
    answer:
      "The Tech Stack Optimizer tracks your software spend from your ledger and uses AI to spot overlap, unused tools, and savings opportunities — so you can trim what you don't need and keep your tooling lean. It groups your tools by who you paid, shows how often each renews and whether it auto-renews, and has an Add to Bills button so each renewal lands on your calendar.",
    keywords: ["tech stack", "software", "subscriptions", "optimizer", "saas", "tools", "spend"],
  },
  {
    id: "fi-import",
    category: "Finance",
    question: "Can I import my financial data?",
    answer:
      "Yes. You can import a statement, and the system parses the transactions so you can review and commit them into your Finance Center ledger rather than entering everything by hand.",
    keywords: ["import", "statement", "csv import", "bank", "transactions", "upload"],
  },

  // ---- Operations ----
  {
    id: "op-pillars",
    category: "Operations",
    question: "What are the 8 operational pillars?",
    answer:
      "The 8 pillars are the operational backbone of your business: Customer Acquisition, Sales Journey, Onboarding, Support/Customer Service, Communication, Fulfillment, Internal Process & Culture, and Referral Process. You don't set them by hand: the Suite scores each pillar 0-100 from your Brain and Profit assessments, your Quick Pulse check-ins, what you do in the Suite (leads, pipeline, SOPs, email sequences, referrals) and the Go deeper questions for that pillar, using the same four phases as the rest of the app. The average of the eight feeds your Operations score and your overall business health.",
    keywords: ["operations", "8 pillars", "pillars", "operational", "acquisition", "onboarding", "fulfillment", "score", "scored"],
  },
  {
    id: "op-pillar-not-scored",
    category: "Operations",
    question: "Why does an operational pillar say 'Not scored yet', and is it the same for every account?",
    answer:
      "Every account's pillars are scored the same way, from that account's own data only. A pillar shows 'Not scored yet' when the Suite has nothing to score it from: no Profit or Brain answers that apply, no Quick Pulse check-in, no matching activity in the Suite, and none of its Go deeper questions answered. Each answered input adds to the score, and a pillar's card lists exactly what it is built from and what is still missing. The quickest way to bring a pillar in is to answer its Go deeper questions on the Operations page, then take your Quick Pulse check-in. Open-text answers help your AI insights but are not scored; choice answers are.",
    keywords: ["not scored", "pillar", "score", "go deeper", "operations", "why", "missing", "no score"],
  },
  {
    id: "op-status",
    category: "Operations",
    question: "How do I improve an operational pillar's score?",
    answer:
      "Each pillar card on the Operations page shows its score and exactly what it is built from, so you can see what is lifting it and what is holding it back. To raise it: answer that pillar's Go deeper questions (some pillars cannot be scored until you do), write the matching SOP in Playbook & SOPs, take your Quick Pulse check-in, and keep using the Suite for that area (for example run a pipeline, set up email sequences, or track referrals). A pillar that scores 40 or below sends you a notification. Add notes on each card for yourself. The AI Operations Insights card reads your scores and tells you where to focus next.",
    keywords: ["update pillar", "improve pillar", "pillar score", "status", "needs attention", "operations insights", "notes", "go deeper"],
  },

  // ---- Growth & Reviews ----
  {
    id: "gr-reviews",
    category: "Growth & Reviews",
    question: "How does review / testimonial collection work?",
    answer:
      "The Reviews section runs your testimonial collection system. You can request reviews from clients and gather social proof that strengthens your marketing and sales. A quick win even prompts you to send a testimonial request to your best client.",
    keywords: ["reviews", "testimonial", "collect", "social proof", "feedback"],
  },

  // ---- AI & Automation ----
  {
    id: "segments-autotag",
    category: "AI & Automation",
    question: "How do I tie my existing income, tasks and goals to a business segment?",
    answer:
      "On Business Segments, once you have a segment, a panel shows how many items aren't tied to one yet. Choose Suggest tags and your assistant reads your income and expenses (repeats are grouped), tasks, plan goals and sales activity, and proposes a segment for each from the wording and what it knows about how your business is organized. You review every suggestion — untick or change any, leave general overhead untagged — then apply. Nothing changes until you confirm, and existing tags are never overwritten. Tagged activity is what lets each segment's score show where work is needed and where it's progressing.",
    keywords: ["segment", "tag", "untagged", "auto tag", "assistant", "income", "tasks", "goals", "sales", "offering"],
  },
  {
    id: "alignment-ai",
    category: "AI & Automation",
    question: "How does my assistant work in the Alignment section?",
    answer:
      "Each Alignment page has a read written by your own assistant, saved to your account: Business Alignment gives a briefing on what your score and phase mean and three moves you can add to your tasks with one click; Progress reads what has moved since your baseline and why; the Alignment Profile is a written portrait of you and your business from your Brain, Soul and Profit answers (private answers are never included); Business Segments compares your businesses and segments using the income you tag to each; Reviews reads what your clients say and finds lines worth using in your marketing. All of it feeds back into your assistant, so Daily Compass insights, Quick Wins and Scripts know it too.",
    keywords: ["alignment", "progress", "segments", "profile", "reviews", "testimonials", "briefing", "assistant", "baseline"],
  },
  {
    id: "reviews-collect",
    category: "Content & Social",
    question: "How do I collect client reviews and testimonials?",
    answer:
      "Open Reviews and choose Request a review. Enter the client's name (and email if you want a one-click email), and your assistant can draft the note. You get a personal link to send yourself — nothing is emailed for you. When they open it they see a simple form for a rating, a few words, and permission to share; their review lands in your list as Pending for you to Approve, Feature or Hide. Approved reviews can become a post in your Content Calendar with one click, and your assistant reads them to find your strongest proof. Each link takes exactly one review.",
    keywords: ["reviews", "testimonials", "collect", "request a review", "client feedback", "social proof"],
  },
  {
    id: "planning-ai",
    category: "AI & Automation",
    question: "How does my AI assistant help with Strategic Planning?",
    answer:
      "Every planning area runs on your own assistant, using your own AI key and following your standing instructions. It reads everything it knows about you — assessments, your Business, Marketing, Sales and Forecasting plans, goals, budgets, forecast, pipeline and tasks — so what it drafts stays consistent across them. Planning Hub: a briefing on where your plans stand and your next three moves. Plans: draft each section, review on a schedule, generate goals, and build proposals. Sales Plan: suggests weekly activity targets that become your goals in Sales Activities and the Weekly View. Forecasting: reads the forecast and suggests income goals that feed the Financial Pulse. Finance: assesses your financial health and suggests a budget from what you actually spend. Everything it writes is saved to your account under your assistant's name, and every other part of the Suite — Daily Compass insights, Quick Wins, Scripts — draws on the same plans.",
    keywords: ["planning", "assistant", "business plan", "marketing plan", "sales plan", "forecast", "finance", "budget", "briefing", "goals", "strategic"],
  },
  {
    id: "scripts-templates",
    category: "AI & Automation",
    question: "What are Scripts & Templates, and can I make my own?",
    keywords: ["scripts", "templates", "library", "starter library", "my library", "fill in", "personalize", "sales script", "email template", "save"],
    answer:
      "Scripts & Templates (Daily Compass) has a Starter Library of 200 ready-to-use scripts, emails and DMs (25 in each of 8 categories): Sales, Prospecting, Objections, Onboarding, Follow-up, Content, Nurture and Closing. Open one and use Fill in & personalize to type in the blanks, or ask your AI assistant to rewrite it in your voice using what you've told it about your business (shorter, warmer, more direct, or your own instruction). Save any of them to My Library to keep your own copy, or write or generate new ones. What you save in My Library is private to your account — no other client can see it. Each one can be tagged with the platforms it's for (Instagram, Facebook, LinkedIn, YouTube, Spotify, Email, DM or Text): pick them in the editor, filter with the Platform buttons, click a platform badge on any card to see everything for it, or type the platform in search. Your DM scripts are grouped under each platform (LinkedIn, Facebook, Instagram, WhatsApp, then every platform) and listed in step order.",
  },
  {
    id: "ai-bot",
    category: "AI & Automation",
    question: "How does the AI in LifeCharter work?",
    answer:
      "Your AI assistant (called Sidekick until you name it yourself in Settings → AI Assistant) is woven throughout the app: it grades your financial health, suggests Quick Wins tailored to your weakest areas, generates Daily Compass insights grounded in your 12 dimensions and 8 pillars, optimizes your tech stack, and answers your questions in the Travel Partner widget. It uses your own connected AI key. It always has a short map of the whole Command Suite in mind (where things live, how scores work, what it can do for you), and it uses the Help library for step-by-step how-to questions.",
    keywords: ["ai", "mariposa", "bot", "assistant", "intelligence", "how ai works"],
  },
  {
    id: "ai-key",
    category: "AI & Automation",
    question: "Why do I need to connect an AI key?",
    answer:
      "AI features (health analysis, insights, Quick Win suggestions, tech-stack optimization, Ask answers) run on your own AI key, connected in Settings / AI Guide. If a feature says it needs a key, that's what it's asking for. Your key stays yours and powers all the AI in the app. It can be a Claude API key from Anthropic (platform.claude.com/settings/keys, starts with sk-ant-) or an OpenAI API key (platform.openai.com/api-keys) — the Suite recognizes which and runs every AI feature on it, and switching later keeps your assistant's memory. An API key is different from a Claude.ai or ChatGPT account, so those logins won't work. The company you choose charges your own account for what you use. With OpenAI, setting up should cost you less than $5, one time, and day-to-day use is minimal, an estimated $0.20 a day (an estimate, not a guarantee, because your own use sets the real cost); Claude's prices differ. Voice notes need an OpenAI key. We suggest creating a separate key just for the Command Suite so you can see exactly what it costs. The Travel Partner widget in the corner of the screen does not use your key, so asking it for help costs nothing, and you do not need to upgrade your ChatGPT plan. LifeCharter does not receive any of that charge and has no control over either company's prices.",
    keywords: ["ai key", "api key", "connect key", "openai", "settings", "needs key"],
  },
  {
    id: "ai-scripts",
    category: "AI & Automation",
    question: "What are Scripts & Templates?",
    answer:
      "Scripts & Templates is a live directory of reusable scripts for common conversations — sales calls, follow-ups, outreach, objections — stored by category. You get starter scripts to begin with, can search/favorite/copy/edit them, and create new ones two ways: write it yourself, or 'AI (guided)' which asks a few questions (purpose, audience, channel, tone, key points) and drafts a script you can edit before saving.",
    keywords: ["scripts", "templates", "script", "conversation", "directory", "generate script", "objections"],
  },
  {
    id: "ai-content",
    category: "AI & Automation",
    question: "How do Create Content and the Content Calendar work?",
    answer:
      "They're one place now: the Content Calendar, the first page in the Marketing section of the left menu. Use Create content to write a post, pick platforms from your connected accounts, draft the caption + hashtags with AI, add media, and save as draft, schedule, or publish now through PostStream. Every post shows on its day, color-coded by status. Open any planned post and choose Schedule or publish to send it through PostStream from the calendar — the two stay linked, so a post that goes out (or one you make directly in PostStream) shows up as posted on the calendar and counts once.",
    keywords: ["content", "create content", "content calendar", "poststream", "social", "posts", "schedule", "publish"],
  },

  // ---- Integrations ----
  {
    id: "in-poststream",
    category: "Integrations",
    question: "What is PostStream?",
    answer:
      "PostStream is not available on client accounts right now; it is restricted to LifeCharter's own account. PostStream (Post Bridge) powers creating and scheduling social posts across Instagram, YouTube, TikTok, X, Bluesky, LinkedIn, Facebook, Threads, Reddit, and Pinterest — it's the engine behind Create Content and the Content Calendar. Connect it with your PostStream API key in Settings → Integrations; saving validates the key live, and your connected channels then populate the platform picker.",
    keywords: ["poststream", "post bridge", "social", "scheduling", "posts", "content integration", "channels"],
  },

  // ---- Account & Settings ----
  {
    id: "as-settings",
    category: "Account & Settings",
    question: "What can I manage in Settings?",
    answer:
      "Settings is where you connect integrations and your AI key, connect your Google and Microsoft email and calendar accounts, configure your AI Guide, choose your time zone and task-reminder preferences (Profile), and manage your account, team and workspace. If a feature needs a key or a connection, Settings is where you add it.",
    keywords: ["settings", "account", "workspace", "manage", "configure", "integrations panel", "profile", "time zone", "reminders"],
  },

  // ---- Planning (Hub + plan builders + reviews + proposals) ----
  {
    id: "pl-hub",
    category: "Planning",
    question: "What is the Planning Hub?",
    answer:
      "The Planning Hub is your strategic command surface. It rolls up live status for your Business Plan, Marketing Plan, Sales Plan, Financial Forecasting, and Finance — each card shows real metrics (goal completeness, pipeline value, MTD/YTD net) plus a status and last-updated. Below the cards it holds your Upcoming Reviews and Review History, and the actions New Planning Session, Export All Plans, and Create Proposal.",
    keywords: ["planning hub", "planning", "hub", "rollup", "strategic", "overview"],
  },
  {
    id: "pl-builder",
    category: "Planning",
    question: "How do I build a plan?",
    answer:
      "Open a plan (Business, Marketing, Sales, or Forecasting) and use the Build tab. Each plan is a set of sections; the foundational ones are marked 'Foundational,' the rest are optional depth. For any section you can answer its questions (they save on their own) and click 'Draft with AI' — it writes that section from your Brain/Soul/Profit assessments, your answers, and your other sections. Edit freely; it autosaves. Two meters show your baseline and overall depth.",
    keywords: ["build plan", "plan builder", "sections", "draft with ai", "foundational", "baseline", "how to build"],
  },
  {
    id: "pl-baseline",
    category: "Planning",
    question: "What is the foundational baseline and is it required?",
    answer:
      "The baseline is the practical minimum that makes a plan meaningful — the sections marked 'Foundational.' It's strongly guided but never blocks you: the app nudges you to complete it and shows a baseline meter, but you can go as deep or as light as you want. Completing your Business Plan's baseline also lifts your business-health score.",
    keywords: ["baseline", "foundational", "required", "minimum", "meaningful plan"],
  },
  {
    id: "pl-reviews",
    category: "Planning",
    question: "How do plan reviews work?",
    answer:
      "On any plan's Reviews tab, pick a cadence — monthly, quarterly, semi-annual, or annual — and generate an AI review. It reads your plan against your real numbers and goals, then celebrates specific strengths, flags areas needing attention each with a concrete fix, and names the single highest-leverage next move. Every review is saved to history.",
    keywords: ["plan review", "review", "monthly", "quarterly", "annual", "cadence", "strengths", "attention"],
  },
  {
    id: "pl-proposal",
    category: "Planning",
    question: "How do I create a grant or proposal?",
    answer:
      "On the Planning Hub, click Create Proposal. Pick a type (grant application, investor request, partnership, loan narrative, or sponsorship), optionally name the funder, and generate — the AI assembles a full draft from your completed plans and your numbers. You can download it as Markdown and edit. The more of your plans you've written, the richer the proposal.",
    keywords: ["proposal", "grant", "grant application", "investor", "loan", "sponsorship", "funding", "create proposal"],
  },
  {
    id: "pl-goals",
    category: "Planning",
    question: "What's the difference between plan sections and goals?",
    answer:
      "Sections (the Build tab) are the written substance of your plan — vision, market, revenue model, and so on. Goals (the Goals tab) are the concrete outcomes you track, each with a status (not started, in progress, met, slipped). Goals can be AI-generated from your assessments and feed your progress and business health.",
    keywords: ["goals", "sections", "difference", "goal status", "progress"],
  },
  {
    id: "pl-export",
    category: "Planning",
    question: "Can I export all my plans at once?",
    answer:
      "Yes. On the Planning Hub, Export All Plans downloads one combined Markdown document with every plan and its goals, your finance snapshot, the forecast scenarios, and your review schedule — a single portable strategic document.",
    keywords: ["export", "export plans", "download", "markdown", "combined"],
  },

  // ---- Forecasting ----
  {
    id: "fc-what",
    category: "Forecasting",
    question: "How does Financial Forecasting work?",
    answer:
      "Forecasting projects your revenue, expenses, and net forward from your trailing ledger run-rate plus your open sales pipeline. It shows three scenarios — conservative, expected, and optimistic — with a month-by-month breakdown and cumulative totals. It lives under the Planning Hub and also has its own sidebar link.",
    keywords: ["forecasting", "forecast", "projections", "revenue projection", "scenarios"],
  },
  {
    id: "fc-assumptions",
    category: "Forecasting",
    question: "What assumptions can I change in the forecast?",
    answer:
      "Four: the horizon (how many months to project), expected monthly growth %, what share of your open pipeline closes over the horizon, and an expense ratio (leave it at 0 to derive it automatically from your actuals). Change them and hit Recalculate — the three scenarios update, with conservative and optimistic set a step below and above your expected case.",
    keywords: ["forecast assumptions", "growth", "pipeline close", "expense ratio", "horizon", "recalculate"],
  },
  {
    id: "fc-plan",
    category: "Forecasting",
    question: "What is the Forecast Plan on the forecasting page?",
    answer:
      "Below the calculator, the Forecast Plan is the narrative behind your numbers — revenue streams and drivers, your key growth assumptions and why they're realistic, your financial targets, and the risks and levers. Like the other plans, AI can draft each section, and you can run cadence reviews on it.",
    keywords: ["forecast plan", "revenue streams", "assumptions rationale", "targets", "risks", "levers"],
  },

  // ---- Sales (activities) ----
  {
    id: "sa-activities",
    category: "Sales",
    question: "How do Sales Activities work?",
    answer:
      "Sales Activities logs every touch — calls, follow-ups, emails, DMs, meetings, demos, proposals — with a contact, priority, dollar value, date, and outcome. It aggregates them into tiles (total activities, open pipeline value, won value, conversion rate) and a this-week-vs-goals panel with editable weekly targets. Each DM you log with I sent it on an Outreach Pipelines card is added here for you as a DM, so your weekly DM tally and goal count it, and like every logged activity it feeds your Sales business health score. You can also add one fast from the '+' quick-add menu.",
    keywords: ["sales activities", "log activity", "calls", "pipeline", "conversion", "aggregate", "touches"],
  },
  {
    id: "sa-report",
    category: "Sales",
    question: "Can I report on my sales activity?",
    answer:
      "Yes. In Sales Activities, the Report button lets you pick a date range (or leave it blank for all-time) and either generate an AI-written performance summary (what's working, where the gaps are, the highest-leverage next move) or download a CSV of every activity with totals.",
    keywords: ["sales report", "report", "csv", "ai summary", "performance", "date range"],
  },

  // ---- Content & Social ----
  {
    id: "gs-lc-fledge",
    category: "Content & Social",
    question: "What is LC Fledge, and does my Content Calendar change?",
    answer:
      "LC Fledge (fledge.lccommandsuite.com) is LifeCharter's own social posting app: you connect your social accounts once, then write, schedule and publish posts to them from one place. It is live for AmiLynne today with Bluesky, Facebook Pages, Instagram, LinkedIn and YouTube working. LinkedIn is personal profiles only (company Pages are not supported yet), and YouTube videos posted through Fledge stay Private until Google's audit is passed. Threads is built but not connected yet, and TikTok, Pinterest and X are not available. More platforms are being added and approved. It is not open to clients yet. Nothing changes for you now: your Content Calendar still publishes through PostStream exactly as before. When Fledge is approved for every platform, the Content Calendar will move over to it, you will be told ahead of time, and this Help library will explain the new steps.",
    keywords: ["fledge", "lc fledge", "social posting", "publish", "poststream", "content calendar", "social accounts", "schedule posts"],
  },
  {
    id: "cs-connect",
    category: "Content & Social",
    question: "How do I connect my social accounts?",
    answer:
      "PostStream is not available on client accounts right now, so there is no key to add. (Earlier guidance, no longer applies:) Add your PostStream API key in Settings → Integrations. Saving validates it live; once connected, your linked channels (Instagram, LinkedIn, X, Facebook, and more) appear as options when you compose in Create Content.",
    keywords: ["connect social", "poststream key", "accounts", "channels", "integrations"],
  },
  {
    id: "cs-schedule",
    category: "Content & Social",
    question: "How do I schedule or publish a post?",
    answer:
      "On the Content Calendar, click Create content (or open a planned post and choose Schedule or publish). Pick platforms, add media if you like, then choose Save as draft, Schedule (with a date and time), or Publish now. Scheduled and published posts stay on the calendar on their day; deleting a scheduled post there also cancels it in PostStream.",
    keywords: ["schedule post", "publish", "draft", "content calendar", "post"],
  },
  {
    id: "cs-caption",
    category: "Content & Social",
    question: "Can AI write my captions?",
    answer:
      "Yes. In Create Content, type a short idea and click Draft — your AI guide writes a platform-native caption plus hashtags, tuned to the platforms you selected. Edit it before scheduling or publishing.",
    keywords: ["caption", "ai caption", "hashtags", "draft caption", "write post"],
  },

  // ---- Calendar & Connections ----
  {
    id: "cal-connect",
    category: "Calendar & Connections",
    question: "How do I connect my calendar and email?",
    answer:
      "Google accounts connect for sending email and your calendar: the Suite sends your replies from your own Gmail address and uses your calendar for booking, but it does not read your Gmail inbox, so read your messages in Gmail itself. Microsoft 365 accounts also show your inbox in the Suite. In Settings → Integrations, the Calendar & Email card lists every email account you've connected and how many your plan allows (for example '1 of 3 used'). Use 'Add Google account' or 'Add Microsoft 365 account' to sign in with real Google or Microsoft credentials, and Disconnect to remove one. Connected accounts power your dashboard inbox and Today's Schedule, and let the app add events for you. Your connections are private to your account.",
    keywords: ["connect calendar", "google", "microsoft", "email", "outlook", "calendar email", "add account", "disconnect", "gmail"],
  },
  {
    id: "cal-write",
    category: "Calendar & Connections",
    question: "Why does it say my Google calendar is read-only?",
    answer:
      "Your original Google connection granted read-only calendar access, so the app can show your events but not add them. To let it write events, go to Settings → Integrations, and use 'Add Google account' to sign in with that same Google account again, approving the calendar permission. The read-only note under the account disappears once it's done. Microsoft has write access by default.",
    keywords: ["read-only", "calendar write", "reconnect google", "add events", "permission", "scope"],
  },
  {
    id: "cal-planning",
    category: "Calendar & Connections",
    question: "Does scheduling a planning session add it to my calendar?",
    answer:
      "Yes — when you schedule a planning session with a date (and time) on the Planning Hub, it creates a real event on your connected calendar that day, and the session shows an 'On calendar' badge. If Google is still read-only, it schedules in the hub and prompts you to reconnect for calendar access.",
    keywords: ["planning session calendar", "add to calendar", "event", "on calendar", "schedule session"],
  },
  {
    id: "cal-booking-links",
    category: "Calendar & Connections",
    question: "How do booking links (Calendars) work?",
    answer:
      "Clients & Sales → Calendars gives you booking pages like Calendly. Add hosts, send each host their private connect link so their Google or Microsoft calendar is checked for busy times, then create a calendar with its length, buffers, questions and where you'll meet. Every booking lands in Contacts and can start a sequence or open a Pipeline deal. Confirmation and reminder emails go out through your own Resend account and verified domain (Contacts → Email sending); until then, bookings still work and the host's calendar invite still goes out.",
    keywords: ["booking link", "calendly", "calendars", "book a call", "appointments", "hosts", "reminders", "scheduling page"],
  },

  // ---- Getting Started (navigation) ----
  {
    id: "gs-quick-add",
    category: "Getting Started",
    question: "What does the + button in the top bar do?",
    answer:
      "The '+' is a quick-add menu. It opens a short list to instantly create a new task (a small form right there, with an optional due date, time and 'due by' or 'do it at' choice), log a sale, create content, or schedule a planning session. The light bulb next to it is for a glitch, a suggestion or feedback; the bell is your notifications; the '?' opens Help & Q&A.",
    keywords: ["plus button", "quick add", "top bar", "new task", "shortcut", "navigation", "due date", "time"],
  },
  {
    id: "gs-feedback-bulb",
    category: "Getting Started",
    question: "What's the light bulb in the top bar for?",
    answer:
      "Click it for three choices. Something's not working lets you describe a glitch and, if you check the box, also opens a real support ticket our team follows up on — either way it shows up under Help → Contact Support → \"Glitches your team has reported,\" visible only to your own account. I have a suggestion and General feedback both go on a shared board at the bottom of that same page that every Command Suite user can see and thumbs-up (you can also post straight onto either board from that page with the Share a suggestion and Share your feedback buttons, and our team is emailed whenever something is posted) — voting tells us how many people want the same thing. We can mark any of the three Open, Under review, Planned, Shipped or Closed, which shows right on the item.",
    keywords: ["light bulb", "lightbulb", "feedback", "suggestion", "glitch", "bug report", "vote", "thumbs up", "roadmap", "feature request"],
  },
  {
    id: "gs-accountability-partner",
    category: "Getting Started",
    question: "How do I set up an accountability partner?",
    answer:
      "Open Daily Operations → Accountability Partner and choose Invite an accountability partner. Add their name and email. Your partner can be another Command Suite client or anyone outside the system: someone without an account gets a private link by email and needs nothing to sign up for. Your partner never sees your account. They see only the commitments you add on this page, and you see only what they add. You can have up to three partners at a time, and either of you can pause or end a partnership whenever you like. Don't have someone in mind? The Collective has a Find an Accountability Partner channel under Community, where members share what they're working on and the kind of accountability that helps them; when you find a fit, invite them from this page.",
    keywords: ["accountability", "accountability partner", "partner", "invite", "buddy", "check in", "hold me accountable"],
  },
  {
    id: "gs-accountability-how",
    category: "Getting Started",
    question: "What can I do on the Accountability Partner page?",
    answer:
      "Commitments: add tasks, milestones, projects, deadlines or habits (or share one of your existing tasks), mark them as a promise, and attach a reward and what happens if it slips. Both of you can leave notes on any commitment. Encouragement: send a template message (Encourage, Nudge, Inspire, Support, Celebrate), save your own, or tap Write some for me for AI-written options; the I'm stuck button asks your partner for support in one tap. Check-in: a five-minute weekly note on what went well, where you got stuck and what you're committing to. Our agreement: each of you writes how you want to be held accountable, the tone that works for you, your rewards, and what happens if something slips. You choose whether that is a pledge in writing, tracked on each commitment as followed through or not, both, or kept light. Wins: everything either of you has finished. You also get a friendly reminder the day before something is due and a gentle note if it slips. New encouragement, nudges, I'm stuck requests, your partner's wins and invitations also show up in the bell at the top, so you see them right away; they clear once you open the page.",
    keywords: ["accountability", "commitments", "encouragement", "nudge", "check-in", "agreement", "reward", "consequence", "stuck", "wins", "streak"],
  },
  {
    id: "gs-accountability-calls",
    category: "Getting Started",
    question: "How do I schedule a call with my accountability partner?",
    answer:
      "Open your partner and tap the Calls tab. Quick call: tap In 30 minutes, In an hour, This evening or Tomorrow and your partner gets a request they can accept in one tap. Standing call: pick the day or days, the time, every week or every other week, and how long, then propose it. Once your partner says yes it is confirmed and both of you get an email with a calendar file that adds it to Apple, Google or Outlook with a reminder 10 minutes before. Everyone sees times in their own timezone, and a standing call keeps its clock time through daylight saving. Put your Zoom or Meet link (or a phone number) in the How will you two connect box and it is added to every call you set up. A request waiting for you, and a call starting within the hour, show in the bell at the top and at the top of your partner page, where Join opens the call link. You can skip a single date, withdraw a request, or cancel a call at any time. Partners outside the Suite do all of this from their private link.",
    keywords: ["accountability", "call", "schedule", "recurring", "weekly", "quick call", "calendar", "zoom", "reminder", "partner"],
  },
  {
    id: "gs-accountability-ai",
    category: "Getting Started",
    question: "Does the Accountability Partner page have AI help, and who pays for it?",
    answer:
      "Yes. Draft it with AI on the Our agreement tab writes how you'd like to be held accountable, your rewards and what happens if you miss something, from a few words about how you work. Suggest a reward on a commitment and Write some for me on the Encouragement tab work the same way. It uses your own AI key (Settings → AI Assistant) and sees only what you type on this page, never your business data. When your partner is outside the Suite, their writing help runs on your key, with a daily limit. Consequences are always self-chosen and kept kind: the AI will soften anything that shames or harms.",
    keywords: ["accountability", "ai", "draft", "write for me", "reward", "consequence", "key"],
  },
  {
    id: "gs-accountability-coach",
    category: "Getting Started",
    question: "Can my coach see my accountability partnership?",
    answer:
      "Only if you choose. On a partnership page, turn on Let my coach see this and your coach gets a read-only view of it. Turn it off any time and she can no longer see it. Your partner sees a note on their page whenever your coach can see the partnership, so nothing is hidden from them, and a coach can't change anything.",
    keywords: ["accountability", "coach", "visible", "privacy", "read-only"],
  },

  // ---- Business Alignment (scoring + plans) ----
  {
    id: "ba-plan-health",
    category: "Business Alignment",
    question: "How do my plans affect my business health score?",
    answer:
      "Your Business Plan is a source in the scoring engine: as you fill its foundational sections, its completeness feeds your business-health score (it stays neutral until you start, so a blank plan never penalizes you). Combined with your 12-dimension assessments, operational pillars, and pulse check-ins, this makes your health reflect both where you are and how solid your plan foundation is.",
    keywords: ["business health", "score", "plan completeness", "scoring", "health score", "dimensions"],
  },
  {
    id: "ba-assessments-detail",
    category: "Business Alignment",
    question: "What do the Brain, Soul, and Profit assessments each cover?",
    answer:
      "Brain maps your business systems — marketing, sales, operations, finance, team, and more — in your own words. Soul captures your identity, values, calling, and story. Profit scores your 12 business dimensions. Together they seed your scores and give the AI the context it uses to draft your plans, reviews, and proposals in your real voice and situation.",
    keywords: ["brain", "soul", "profit", "assessment", "what covers", "identity", "systems"],
  },

  // ---- Tasks, time zone, reminders, plans (added Sept 2026) ----
  {
    id: "dr-task-time",
    category: "Daily Rhythm",
    question: "Can I give a task a due date and a time?",
    answer:
      "Yes. When you add a task (dashboard Add Task, the Tasks page, or the + quick-add), set an optional date and time of day. Choose 'Due by this time' for a deadline, or 'Do it at this time' to set it aside on your schedule. A date with no time means due by the end of that day. The task card shows a label like 'Due by 3:00 PM', 'At 11:00 AM', 'Due today' or 'Overdue', tasks with times sort soonest first, and timed tasks due today also appear in Today's Schedule next to your calendar events. On the Tasks page you can change or remove a task's date and time later.",
    keywords: ["due date", "time", "deadline", "due by", "schedule a task", "set time", "task time", "overdue", "at this time"],
  },
  {
    id: "dr-recurring",
    category: "Daily Rhythm",
    question: "How do recurring tasks work?",
    answer:
      "Recurring tasks live in the fourth column of the Priority Tasks card on the dashboard. Click the + next to RECURRING to add one: give it a title, choose how often it repeats (every day, certain days of the week — with a 'Weekdays only' shortcut — or once a month on a day you pick; a task set for the 31st lands on the last day of shorter months), and optionally a time of day ('due by' or 'do it at'). The column shows only what's due today; check a task off and it stays ticked for the day, then resets on its next day. Timed recurring tasks also appear in Today's Schedule and trigger reminders. To change or stop one, click its name in the RECURRING column (or click the + to see all of them, including ones not due today), then use the pencil to edit it (title, schedule, time or priority) or the trash can to delete it. Editing keeps the days you've already checked off.",
    keywords: ["recurring", "repeat", "repeating", "daily task", "weekly task", "monthly task", "habit", "check off", "cadence", "routine"],
  },
  {
    id: "dr-task-reminders",
    category: "Daily Rhythm",
    question: "How do deadline reminders work?",
    answer:
      "Any task or recurring task with a time of day gets a reminder before it's due. In the app, the bell shows 'Due in 20 min' (or 'Starts in 20 min') once it's inside your reminder window. If email reminders are on, you also get one email — once per task — at that point. Change how far ahead (10 minutes to 2 hours) or turn the email off in Settings → Profile → Task reminders. Tasks with only a date (no time) don't send reminders; the bell flags them once they're overdue.",
    keywords: ["reminder", "reminders", "remind me", "notify", "email reminder", "deadline", "due soon", "lead time", "alert"],
  },
  {
    id: "fi-goals",
    category: "Finance",
    question: "How do I set an income goal and see my progress?",
    answer:
      "Your monthly income goal is the income target in Finance → Budget (you can also set it right on the dashboard's Financial Pulse card). Switch the card to Month to see the percentage of it reached. Yearly defaults to 12 times your monthly goal and weekly to the yearly goal divided by 52 — or click 'Edit goal' on the Week or Year view to set your own number for that period. The percentage is your income so far in that period divided by its goal. Growing month by month? In Finance → Budget, the Month-by-month income goals card lets you give each of the next 12 months its own goal. Your Financial Pulse follows it: this month's goal is that month's own number, the week is that goal spread over its weeks, and the year adds up your month goals for the calendar year. A month with no goal of its own uses your monthly goal. Goals are private to your account.",
    keywords: ["goal", "income goal", "revenue goal", "target", "percent", "progress", "financial pulse", "weekly goal", "yearly goal", "monthly goal"],
  },
  {
    id: "as-timezone",
    category: "Account & Settings",
    question: "How do I set my time zone?",
    answer:
      "Use the small time zone menu next to the date at the top of your dashboard, or Settings → Profile → Timezone. Your choice is saved to your account and sets your greeting (morning, afternoon, evening), the clock, Today's Schedule, when tasks are due, and where 'this week/month/year' start in the Financial Pulse. Until you choose one, the app uses your browser's time zone. Pick the zone for your city, not just one with the same name: Mountain Time (Denver) and Mountain Time (Edmonton, Alberta) can differ by an hour when one of them is on daylight saving time. Canada's Pacific, Mountain, Saskatchewan, Central and Eastern zones are all in the list.",
    keywords: ["time zone", "timezone", "clock", "greeting", "wrong time", "morning", "evening", "local time"],
  },
  {
    id: "cal-limit",
    category: "Calendar & Connections",
    question: "How many email accounts can I connect?",
    answer:
      "It depends on your plan: Starter includes 1 connected email account, Growth includes 3, and VIP is unlimited. Each Google or Microsoft 365 account you connect counts as one. Settings → Integrations → Calendar & Email shows how many you've used, lets you disconnect one to free a spot, and hides the Add buttons once you're at your limit. Your dashboard inbox and calendar combine every account you've connected.",
    keywords: ["how many", "email accounts", "limit", "multiple accounts", "second email", "add another", "plan limit", "mailboxes", "connect more"],
  },
  {
    id: "as-plans",
    category: "Account & Settings",
    question: "What's the difference between Starter, Growth and VIP?",
    answer:
      "Starter is built for one business running lean (1 business workspace, 1 seat, 1 connected email account, up to 5 integrations, 500 text message reminders a month). Growth gives you room to grow — up to 3 business workspaces, 2 seats, 3 connected email accounts, up to 10 integrations, 1,000 text message reminders a month, monthly 1:1 coaching, and expanded AI limits. VIP removes the limits — unlimited workspaces, seats, email accounts and integrations, customized to you, 2,500 text message reminders a month, priority AI, and white-glove support. Text reminders are rolling out to accounts now. Everything in the Command Suite is included in every plan; the plans differ in capacity and hands-on help. Your current plan and billing are under Settings, where 'Manage billing' opens your billing portal.",
    keywords: ["plans", "tiers", "starter", "growth", "vip", "difference", "upgrade", "limits", "pricing", "billing", "what's included", "texts", "text messages"],
  },
  {
    id: "sms-texts",
    category: "Account & Settings",
    question: "Can the Suite text reminders to my clients? How many texts do I get?",
    answer:
      "Yes, from your own texting number, included in your plan: Starter 500 texts a month, Growth 1,000 and VIP 2,500 (it starts fresh on the 1st; there is no extra charge, texting just pauses if you reach the limit). Open Settings, then Text messages, fill in your business details (US carriers approve every texting number for a real business; an EIN is needed unless you are a sole proprietor) and press Get my texting number. Approval usually takes 5 to 15 business days and the page updates on its own. Once approved, your booking pages show an unticked box: people who tick it get a reminder text the day before and about an hour before. You can turn either off and change the wording; your business name and Reply STOP to opt out are always included. Texts only go out between 8 AM and 9 PM their time and never to anyone who replied STOP. When someone texts back you get an email with a link to their contact, and the Texts section on their contact shows the whole conversation, where you can reply. You can text anyone who ticked the box when they booked or who texted your number first, never someone who replied STOP; every text counts toward your monthly allowance. Text reminders are rolling out to accounts now.",
    keywords: ["text", "texts", "sms", "text message", "text reminders", "reminder text", "phone", "how many texts", "texting number", "a2p", "toll-free", "stop", "opt out"],
  },
  {
    id: "plan-upgrade-what-happens",
    category: "Account & Settings",
    question: "What happens when I upgrade my plan?",
    keywords: ["upgrade", "plan", "change plan", "prorated", "billing", "growth", "vip", "starter", "check-in"],
    answer:
      "You can change your plan yourself: open Settings, then Billing, then Manage billing, and choose a different plan. When you move up, your new plan opens straight away and your card on file is charged the prorated difference for the rest of the billing period. You get an email right away confirming the new plan and the amount, and someone from our team reaches out within 3 business days to help you use what is now open to you. The morning after, you get one short check-in email asking how it is going, with a link to support. If you move down to a cheaper plan, the change happens immediately and the unused part of your current period is credited. Cancelling is not available in the billing portal: please contact support.",
  },
  {
    id: "founder-pricing-lock",
    category: "Account & Settings",
    question: "Is my monthly price locked in? What is founder pricing?",
    keywords: ["founder pricing", "price locked", "lock", "price increase", "monthly fee", "price change", "keep my price", "cancel", "upgrade price", "grandfathered"],
    answer:
      "If you bought a plan at founder pricing (purchases made through December 31, 2026), your monthly fee is locked for as long as your agreement stays continuously in effect: during your first 12 months and month to month after that. It is in Section 3.7 of the Terms of Sale (lccommandsuite.com/legal/terms-of-sale). A few things to know: if you move to a higher or lower plan you pay the founder price for that plan; a card that fails and is fixed within 15 days does not cost you founder pricing; and if you cancel, founder pricing ends and you would pay the price in effect at that time if you came back. Founder pricing belongs to you and your business and cannot be transferred. The lock covers your monthly fee, not features or limits. Do not quote or confirm any new prices: say that anything about future pricing will be announced by LifeCharter directly.",
  },
  {
    id: "payment-failed-what-happens",
    category: "Account & Settings",
    question: "What happens if my payment doesn't go through?",
    keywords: ["payment failed", "payment didn't go through", "declined", "card expired", "past due", "update card", "billing", "renewal", "manage billing"],
    answer:
      "If your monthly payment is declined (usually an expired or replaced card), three things happen: the bell shows 'Your last payment didn't go through', you get an email from LifeCharter saying the same thing, and your plan is marked past due. Fix it in about a minute: open Settings, then Billing, then Manage billing, and update your card. Stripe will try the card again on its own, and your plan keeps its billing dates. If anything still looks wrong afterwards, reply to the email or use Support.",
  },
  {
    id: "as-collective",
    category: "Account & Settings",
    question: "What is The Collective and how do I get to it?",
    answer:
      "The LifeCharter Collective is LifeCharter's community — channels and conversations, events, direct messages, an Alignment Journal, and resources. Open it from 'The Collective' in the left navigation. In a post, Record video films a short clip with your camera, up to 3 minutes. When a host is broadcasting, Live in the top row shows NOW; press it to watch and comment. The row across the top has Main Group (Home), Live Chats (Public channels and Private messages), Events, Training, My Journal, Saved, Notifications, Members, Partners, Live (replays), Support, Help & Q&A and Collective Plus. Home shows member photos, a search box with shortcuts, and posts you can Like, Reply to or save with the bookmark. It has its own look and menu, and a 'Command Suite' button takes you back to the dashboard. It's a separate space from your business data — nothing from your Command Suite is shared with the community.",
    keywords: ["collective", "community", "lifecharter collective", "channels", "events", "journal", "members", "switch"],
  },
  {
    id: "ai-assistant-learns",
    category: "AI & Automation",
    question: "Does my AI assistant learn from my assessments?",
    answer:
      "Yes. Your assistant reads your own Brain, Soul and Profit assessment answers — each one counts as soon as you give it (the Brain and Soul assessments save as you go; you don't have to finish) — along with your live dimension scores, your open and recurring tasks for today, your income against your goals, today's events from the calendars you've connected, and your recent conversation with it, so its advice is about your business rather than generic. Anything you mark sensitive in the Soul assessment is never shown to it. Your data is only ever used for your own account. It also keeps the facts you give it under Settings → AI Assistant → 'What should your assistant know about you and how you work?' (see 'How do I teach my AI assistant about me, my team and how I work?'). It remembers your recent conversation (about the last six hours), so older advice never overrides what is true in your account today. Your conversation stays on the AI Assistant card, newest first. 'New conversation' starts a fresh one and saves the old one under 'Past conversations' (read, continue or delete it); your assistant still knows your account, your Teach notes and your settings. When you tell it something lasting about you or your team, it offers to save it to your Teach notes so you never repeat yourself.",
    keywords: ["assistant", "ai", "learn", "learns", "assessments", "memory", "remember", "personalized", "sensitive", "private", "clear memory", "new conversation", "past conversations", "brain", "soul", "profit"],
  },
  {
    id: "ai-assistant-instructions",
    category: "AI & Automation",
    question: "Can I tell my AI assistant how to reply?",
    answer:
      "Yes. In Settings → AI Assistant, the 'How should your assistant reply?' box holds standing instructions it follows every time — for example 'be direct and skip the pep talk', 'keep answers under 80 words', 'use short bullet points', or 'always end with one next step'. Tap the suggestions to add them, edit freely (up to 1,500 characters), and click Save. Instructions shape tone, length, format and focus; your assistant still only uses your own information and never invents facts. You can rename it in the same place, and start a fresh conversation with 'New conversation' on the dashboard's AI Assistant card (the old one is saved under Past conversations).",
    keywords: ["instructions", "how to reply", "tone", "style", "shorter", "bullet", "customize", "assistant", "name", "rename", "personality", "format"],
  },

  // ---- Added Sept 28 2026: pages and changes not covered above ----
  {
    id: "gs-sidebar",
    category: "Getting Started",
    question: "How is the menu on the left organized?",
    answer:
      "The left menu follows how you run the business, with like things together, most-used pages first. Daily Operations is today's rhythm: Executive Home, Daily Compass, Tasks, Reminders, Waiting for my approval, Projects, Time, LC Volant, Team Huddle (shown once your account has a team member), Accountability Partner, Quick Capture and The Collective. Clients & Sales is finding and closing clients: Contacts, Pipeline, Calendars, Outreach Pipelines, Offers & Packages, LC Plume, Prospect Qualifier, Tag Library and Affiliates. Marketing is reaching many people at once: Content Calendar, Campaigns & Broadcasts, Events, Landing Pages, Testimonials, Links & Forms, Short Links, Invite Tracker and Meta Lead Ads. Client Delivery is serving clients after they buy: Client Portals, Courses & Memberships and Client Care. Money holds Finance and Payments & Invoices. Alignment & Systems holds the big picture, your four plans and how the business runs: Business Alignment, Goal Ladder, Weekly Review, Progress, Planning Hub, Business Plan, Marketing Plan, Sales Plan, Forecasting, Playbook & SOPs, Operations, Alignment Profile, Legal & Compliance and Year in Review. Settings holds Settings, your AI Assistant, Logins & Passwords and Business Segments. Getting Started holds Set up Suite, First 30 Days, the Starter Guide, the Welcome Overview, Website Review and the Glossary. While you are new, it sits at the top of the menu so it is easy to find, and once every First 30 Days step is complete it moves back to the bottom (or wherever you keep it). Click any section heading to fold it away; a folded section hides all of its pages. You can drag sections and pages into your own order. Your photo and name at the bottom open Light/Dark mode, Sign out and your workspace.",
    keywords: ["menu", "sidebar", "navigation", "left menu", "sections", "where is", "find", "sign out", "log out", "dark mode", "light mode"],
  },
  {
    id: "gs-getting-started-page",
    category: "Getting Started",
    question: "What is the Getting Started page?",
    answer:
      "On newer accounts, Getting Started is one page with three tabs, so there is one place to begin. Your 30 Days is your checklist: it starts with connecting your AI (the three assessments stay locked until it is connected, so your assistant can help you complete them), then Brain, Soul and Profit, then connecting your tools, then four weeks of small steps. A progress bar shows how many steps are done, a Your next step card shows what to do now, and every step ticks itself off when the work is finished. Week 1 opens once your AI is connected and your three assessments are complete. The Big Picture is the Welcome Overview. Look It Up is the User Guide, with the Glossary inside it. When your AI is connected and your assessments are done, Getting Started moves from the top of the menu to the bottom, and it stays there for you. Accounts that started before November 5, 2026 keep Set up Suite, First 30 Days, Starter Guide, Welcome Overview and Glossary as separate menu items, exactly as before.",
    keywords: ["getting started", "start here", "one page", "progress bar", "next step", "set up", "first 30 days", "big picture", "look it up", "glossary", "connect ai first", "where do i begin"],
  },
  {
    id: "gs-setup-suite",
    category: "Getting Started",
    question: "What is Set up Suite?",
    answer:
      "Set up Suite (Getting Started → Set up Suite) is the short setup that makes everything else work: connect your AI, then take the Brain (about 3 to 5 hours), Soul (about 2 to 3 hours) and Profit (about 1 to 2 hours) assessments, in as many sittings as you like because every answer saves as you go, that give your assistant its context and set your business-health baseline. A faster way through: keep ChatGPT or Claude, the one you have already trained on your business, open on one half of your screen and the assessment on the other, and let it help you draft each answer. Then add your website address for your Website Alignment Review. Each step shows whether it's done.",
    keywords: ["set up", "setup", "set up suite", "onboarding", "first steps", "assessments", "connect ai", "website address"],
  },
  {
    id: "ba-growth-roadmap",
    category: "Business Alignment",
    question: "Where is my personalized growth roadmap?",
    answer:
      "On the Business Alignment page, just below your briefing. Once your three assessments are in, press Build my roadmap and your assistant writes your 90-day Growth Roadmap from your own scores and answers: the three areas to focus on first, then three phases (Days 1 to 30, 31 to 60 and 61 to 90) with two or three specific steps each. Every step opens the right screen, and one click adds it to your tasks. Press Refresh any time your scores change. It uses your own AI key, saves with your account, and never quotes your private answers.",
    keywords: ["growth roadmap", "roadmap", "90 day", "plan", "recommendations", "business alignment", "next steps", "assessment results"],
  },
  {
    id: "gs-starter-guide",
    category: "Getting Started",
    question: "Is there a step-by-step guide to setting up?",
    answer:
      "Yes. The Starter Guide is a checklist that takes you from your first sign-in to a Suite that knows you, one small step at a time. It runs for all 30 days, and every day shows how long it should take. Day 1 has five steps (connect your AI, take the Brain, Soul and Profit assessments, and connect one tool; about 6 to 10 hours in all, in as many sittings as you like), each with where to click and how you will know it worked. Days 6 to 30 take you through your money and weekly rhythm, your SOPs and legal checklist, your Business Plan and Marketing Plan, your Ideal Client Profile and first outreach, your goals and projects, setting up email, content, testimonials, and a second review. It also covers a look around Executive Home, your first week of coaching calls, your First 30 Days, and next steps for when you are ready (like bringing your contacts in and connecting your own Resend account so you can email them). Tick each box as you go; your ticks are saved to your account, so they follow you to your phone, iPad and any computer you sign in on. Day 2 includes submitting your website for review, and Day 1 includes bookmarking the guide and the Suite together. Open it from Getting Started → Starter Guide in the menu, or from the Set up Suite page.",
    keywords: ["starter guide", "setup guide", "checklist", "step by step", "getting started", "onboarding", "first steps", "set up"],
  },
  {
    id: "gs-first-30",
    category: "Getting Started",
    question: "What is First 30 Days?",
    answer:
      "First 30 Days (Getting Started → First 30 Days) starts with your three assessments (Brain, Soul and Profit), because everything else in the Suite is informed by your answers. Then come small steps, one week at a time. Week 1: write your vision, add your offers and prices, put open opportunities in the Pipeline, set your monthly income goal. Week 2: record this month's income and expenses, add your regular bills, do your first weekly review, check your forecast and set its assumptions. Week 3 (systems and plans): write your first SOP, answer the Go deeper questions on three of your 8 operational pillars, work through the Legal & Compliance checklist, finish your Business Plan by marking every section complete (that unlocks the printable PDF and Word plan), write your Marketing Plan (your assistant can draft each section), create your Ideal Client Profile in the Prospect Qualifier, set up your Outreach Pipeline and add your first prospects. Week 4: plan five posts or ideas on the Content Calendar, switch on Client Care, break a yearly goal into this quarter, connect your own email sending, take your first monthly Quick Pulse. Each week opens once the one before it is fully checked off, and steps tick themselves off from your own data. The ones that strengthen your lowest scores are marked for you. Your current stage also shows on Executive Home under Your first 30 days.",
    keywords: ["first 30 days", "30 days", "checklist", "getting started", "steps", "onboarding", "new client"],
  },
  {
    id: "dr-quick-capture",
    category: "Daily Rhythm",
    question: "What is Quick Capture?",
    answer:
      "Quick Capture (Daily Operations → Quick Capture) is a phone-friendly page for the two things you jot down on the move: a task, or money in or out. On your phone, press and hold the Command Suite app icon for shortcuts to Quick Capture, the Daily Compass and your tasks.",
    keywords: ["quick capture", "capture", "phone", "mobile", "on the go", "jot", "expense", "income", "shortcut"],
  },
  {
    id: "pl-weekly-review",
    category: "Planning",
    question: "How does the Weekly Review work?",
    answer:
      "Weekly Review (Alignment & Systems → Weekly Review) is a short weekly sit-down with your real numbers: what came in and went out, your tasks and goals, and your assistant's read on what they mean. It suggests next steps with due dates; edit them, untick any you don't want, and they go straight onto your task list. Finishing it marks that week's planning session complete, with the review saved as its notes.",
    keywords: ["weekly review", "review", "weekly", "planning session", "rhythm", "check in", "next steps"],
  },
  {
    id: "pl-goal-ladder",
    category: "Planning",
    question: "What is the Goal Ladder?",
    answer:
      "The Goal Ladder (Alignment & Systems → Goal Ladder) breaks your year's goals into this quarter, this month and this week, so a big goal always has a next step. Choose an area, answer four short questions, and your assistant proposes this quarter's milestones for it; edit them before you save.",
    keywords: ["goal ladder", "goals", "quarter", "quarterly", "milestones", "yearly goal", "break down"],
  },
  {
    id: "sa-offers",
    category: "Sales",
    question: "What goes in Offers & Packages?",
    answer:
      "Offers & Packages (Clients & Sales → Offers & Packages) lists everything you sell: your signature program, packages, retainers and products, each with its price, what's included and who it's for. Deals in your Pipeline point to these offers, and Executive Home shows which offer is bringing in the most. Use the search box above the cards to find an offer by name, price or what's included, and drag the grip on a card to put your offers in the order you want. To stop selling an offer but keep its history, set it to Retired instead of deleting it.",
    keywords: ["offers", "packages", "pricing", "products", "services", "what I sell", "retired"],
  },
  {
    id: "op-sops",
    category: "Operations",
    question: "How do Playbook & SOPs work?",
    answer:
      "Playbook & SOPs (Alignment & Systems → Playbook & SOPs) is how your business runs, written down once. Name a process, jot how you do it today in your own words, and your assistant drafts clean, numbered steps you can edit. Your SOPs make it easier to hand work to a team member and keep things consistent. Each card has an Approve button: approving signs the SOP off, puts it in use and counts it as reviewed today, and a card that has been edited since shows Edited since approved until you approve it again (Withdraw approval sends it back to a draft). Open any SOP to edit it, press Mark reviewed today to keep it current, or Archive it when you no longer use that process: an archived SOP is kept (Show archived brings it back into view, Restore makes it a draft again) but no longer counts toward your Operations score.",
    keywords: ["sop", "sops", "playbook", "process", "procedures", "standard operating procedure", "document", "delegate"],
  },
  {
    id: "op-compliance",
    category: "Operations",
    question: "What is Legal & Compliance?",
    answer:
      "Legal & Compliance (Alignment & Systems → Legal & Compliance) is one checklist for contracts, insurance, licenses and filings. Use 'What applies to my business?' and your assistant suggests which items matter for you. Ticking items off feeds your Legal score in your business health. It's a checklist to keep you organized, not legal advice; check anything important with a qualified professional.",
    keywords: ["legal", "compliance", "contracts", "insurance", "licenses", "filings", "checklist", "legal score"],
  },
  {
    id: "op-compliance-per-business",
    category: "Operations",
    question: "Can each of my businesses have its own Legal & Compliance checklist?",
    answer:
      "Yes. If you run more than one business, choose a business from the switcher at the top of the page and Legal & Compliance shows that business's own checklist, which starts empty so you can tick off what applies to it. 'All businesses' is the account-wide checklist you may already have filled in; nothing there is lost. Your overall Legal figure averages the checklists you have started, and each business's own Legal score on the Progress page uses its own checklist.",
    keywords: ["compliance", "legal", "each business", "per business", "separate checklist", "multiple businesses", "business switcher", "checklist"],
  },
  {
    id: "ba-health-by-business",
    category: "Business Alignment",
    question: "Does each of my businesses get its own health score?",
    answer:
      "Yes. On Progress, 'Health by business' gives each business a score, and choosing one business at the top shows its dimensions. A business starts from your assessment scores (those are for you as a whole) and then moves with what is tied to that business: its tasks (finishing them lifts it, due dates that pass lower it) and its own compliance checklist. A business with nothing tied to it just shows your assessment score and says so. A task you add while a business is chosen at the top belongs to that business.",
    keywords: ["health score", "each business", "per business", "business health", "progress", "score by business", "multiple businesses", "tasks count"],
  },
  {
    id: "ba-tasks-count-toward-health",
    category: "Business Alignment",
    question: "Do the tasks I finish count toward my business health?",
    answer:
      "Yes. Looking at the last 60 days, finished tasks lift your Operations score (the Internal Process & Culture part), and tasks that slip past their due date lower it. A backlog of tasks with no due date is never counted against you, and it takes at least three dated or finished tasks before it moves the score at all. So the way to raise it is simple: set a due date only when you mean it, and finish what you date.",
    keywords: ["tasks", "task completion", "follow through", "operations score", "health", "overdue", "due date", "finish tasks", "score goes up"],
  },
  {
    id: "fin-per-business",
    category: "Finance",
    question: "Can I keep the money for each of my businesses separate?",
    answer:
      "Yes. Money you add (income, expenses and bills) belongs to the business chosen in the switcher at the top of the page, and Income, Expenses, Bills, the Profit & Loss and the Financial Pulse show just that business. 'All businesses' adds them all together. If you already had money entered before you chose a business, a banner on those pages offers to assign it all to the business you have chosen in one click; nothing moves unless you press it. Your budget, income goals and tax set-aside stay for the whole account.",
    keywords: ["finance", "per business", "each business", "separate money", "business switcher", "income", "expenses", "bills", "profit and loss", "assign", "unassigned"],
  },
  {
    id: "gr-website-review",
    category: "Growth & Reviews",
    question: "What is the Website Alignment Review?",
    answer:
      "Every Command Suite client gets a Website Alignment Review, included, for one website on Starter, two on Growth and five on VIP. Add your website address in Set up Suite or on the Website Review page (Getting Started → Website Review); to add another, use Add another website on that page. Within 14 days of joining we read each site against the positioning, voice and offer you build in the Suite and give you the five changes that matter most, plus a Keywords and SEO section: the phrases to aim for, where to put them on your pages and the technical fixes that help search engines find and rank you, then shows how your own AI Assistant can help you carry out each change (it writes the wording and builds your to-do list, and you paste it into your site). You'll get an email when each one is ready, with a Connect with Babs button to book a 30-minute Sip and Soul conversation about what you've learned, and the Review stays on your Website Review page. A website whose Review has not been delivered yet can be taken off your list to free up a place. If your site needs rebuilding, ask about the Website Build.",
    keywords: ["website review", "website alignment", "website", "site", "review", "five changes", "website build"],
  },
  {
    id: "as-team-access",
    category: "Account & Settings",
    question: "How do I give a team member access, and control what they see?",
    answer:
      "In Settings → Team, invite someone by email and choose a role: Admin (runs the account day to day and manages the team; no billing, connected accounts or account deletion), Editor (works on the business: tasks, plans, content, finance and sales activity), Viewer (sees what an Editor sees but changes nothing), or Sales (the sales page only). Then use 'Choose which features they can reach' to turn each area on, view-only or off, or start from a preset such as Virtual assistant, Bookkeeper, Sales, Content, Viewer or Team member (sales, content and support). Three more switches sit under the areas: 'Show only the areas above' (everything else, including the home page and the assistant, stays closed), 'Tasks and Reminders: only their own' (their tasks and reminders stay theirs, and yours stay yours) and 'Cannot delete anything without your permission' (they can add, edit and update, but a delete is refused until you do it for them). Team Huddle is an area you can turn on for a team member too. Under 'My Pages, one at a time' you can give a team member just the custom pages you choose (view or edit) without opening all of My Pages. 'Contacts, calendars & sequences' is its own area. Team members never see your connected inbox, and only the account owner can export contacts or set up your sending domain. For a contractor, advisor or reviewer who should only be in for a while, set 'Access ends on' when you invite them, or on their card later: their login works through that day and stops after it, with a message that their access has ended. Two days before it, a reminder appears in your bell and in your daily alert email. You can choose a new last day to turn it back on, or press 'No end date'. Your AI assistant can do the same from the chat for the owner or an admin: ask who is on the team, add someone as pending (it never emails the invitation, so press Send invite on their card), change a role or access preset, set or remove a last day, or remove someone, each as a card you Approve. Changes apply the next time they open a page. Until a person signs in, their card shows Pending and Invite sent with the date the email went out (Invite not sent means it has not gone yet).",
    keywords: ["team", "team member", "invite", "roles", "permissions", "access", "admin", "editor", "viewer", "assistant", "va", "bookkeeper", "contractor", "advisor", "temporary access", "access ends", "expire", "time limited", "last day", "reviewer"],
  },
  {
    id: "as-activity-log",
    category: "Account & Settings",
    question: "Can I see what my team has done in the account?",
    answer:
      "Yes. The activity log in Settings → Team shows who did what across the account: what was added, changed or deleted, and by whom. Only you and your admins can see it. You can also set a monthly AI limit for each team member so their use of your AI stays within what you choose.",
    keywords: ["activity log", "audit", "history", "who changed", "team activity", "ai limit", "ai cap"],
  },
  {
    id: "gs-coaching-calls",
    category: "Getting Started",
    question: "What coaching calls come with the Command Suite?",
    answer:
      "Executive coaching is part of every Command Suite plan, and the live calls are where it happens. Every week (all times Mountain): Monday 10am, the Weekly Alignment Anchor (last week's wins and challenges, this week's goals; if you make one call a week, make it this one). Tuesday 6pm to 7:15pm, the Dimension Call: Growth on the first Tuesday, the Hope Seat on the second, a SOUL Session on the third, Community on the fourth, and the Flight Crew Mixer (round robin networking) on a fifth Tuesday. Wednesday 2pm, Sales & Marketing Coaching (20 to 30 minutes of teaching, then open support). Thursday 11am, Command Suite Office Hours for anything tech related, with a build-along every other week. Friday 10am, The Inner Command, our mindset call about life and business. The New Client Launch Call is every other Thursday at 1pm (starting October 29) and is built for clients in their first 30 days, but every Command Suite client is welcome to join. Growth and VIP members are invited to a quarterly intensive (a Friday and Saturday, 10am to 2pm on Zoom), and there's an annual in-person retreat for Command Suite clients. The Coaching calls card (Monday to Friday, with Zoom buttons) is on Executive Home and Daily Compass, with This week and Next week tabs so you can plan ahead; on Executive Home you can drag that card wherever you like, and the full schedule and replays are on the Collective's Events page. Each call has its own Zoom room; the first time you join one, Zoom asks you to register once. You don't need to attend them all: pick what serves you each week. Know a founder who'd benefit? Founder's Half Hour, every Tuesday at 1pm, is free and open to everyone.",
    keywords: ["coaching", "calls", "group coaching", "schedule", "alignment anchor", "office hours", "inner command", "mindset", "hope seat", "dimension call", "launch call", "build along", "intensive", "retreat", "support call"],
  },
  {
    id: "gs-call-register",
    category: "Getting Started",
    question: "Do I need to register for each coaching call, and where are the replays?",
    answer:
      "Each call series has its own Zoom room. The first time you join one, Zoom asks for your name and email once; after that the same link takes you straight in every week. Your next 7 days of calls are on Executive Home and Daily Compass (“This week's coaching calls”), with a Join now button that lights up 10 minutes before a call. Replays are in the Collective under Events → Past & replays. Replays are added on their own: once a recorded call's video has finished processing (usually within a few hours), it appears on that session under Events → Past & replays in the Collective.",
    keywords: ["register", "registration", "zoom", "join", "replay", "recording", "coaching call", "link"],
  },
  {
    id: "gs-hope-seat",
    category: "Getting Started",
    question: "What are the Hope Seat and the Flight Crew Mixer?",
    answer:
      "Both are Tuesday Dimension Calls (6:00 to 7:15pm Mountain). On the second Tuesday, one to three members are invited into the Hope Seat for direction and coaching while everyone else holds space and learns alongside them; what's shared there stays in the room. In months with a fifth Tuesday, the call becomes the Flight Crew Mixer: round robin networking so you get to know the founders you're flying with.",
    keywords: ["hope seat", "flight crew mixer", "networking", "round robin", "tuesday", "dimension call"],
  },
  {
    id: "gs-founders-half-hour",
    category: "Getting Started",
    question: "What is Founder's Half Hour, and can I invite someone?",
    answer:
      "Founder's Half Hour is a free 30-minute coaching and mentoring call with Babs every Tuesday at 1pm Mountain, open to everyone. Bring a question about your business and leave with a next step. Yes, invite a friend or a fellow founder: they register at https://us02web.zoom.us/meeting/register/Yv6WtkGmRaGGDLhoPrMMfw. After registering, they get a confirmation with their own link, a reminder the day before and a reminder an hour before; if one lands in Junk, tap Not Junk and add hello@lccommandsuite.com to your contacts.",
    keywords: ["founder's half hour", "founders half hour", "free call", "public call", "invite", "friend", "tuesday noon"],
  },

  // ---- Added Oct 4 2026 ----
  {
    id: "ai-assistant-teach",
    category: "AI & Automation",
    question: "How do I teach my AI assistant about me, my team and how I work?",
    answer:
      "Go to Settings → AI Assistant and fill in the box 'What should your assistant know about you and how you work?' (the 'Teach' link on the dashboard's AI Assistant card opens it). Write plain sentences: who is on your team and what each person handles, the days and hours you work, your busy season, what matters most this quarter, how you like to sell, anything it should always keep in mind. Up to 3,000 characters, private to your account, and you can edit it any time. It is different from 'How should your assistant reply?', which controls its style (short, direct, bullets). Click Save and it applies to your next question.",
    keywords: ["teach", "train", "assistant", "remember", "know about me", "notes", "team", "preferences", "personalize", "ai", "learn"],
  },
  {
    id: "ai-assistant-howto",
    category: "AI & Automation",
    question: "Can my AI assistant tell me how to do things in the Command Suite?",
    answer:
      "Yes. Ask it things like 'where do I add an offer?' or 'how do I connect my calendar?' and it answers from the Command Suite Help library, the same answers you find under Help. If the Help library does not cover your question it says so instead of guessing, and you can reach support from Help → Contact Support.",
    keywords: ["assistant", "how do i", "where do i", "help", "ask", "how to", "mariposa", "sidekick", "guide"],
  },
  {
    id: "ai-assistant-tasks",
    category: "AI & Automation",
    question: "Can my AI assistant tell me my top priorities or the easiest tasks to finish?",
    answer:
      "Yes. Ask it things like 'what are my top three priorities?' or 'what are the five easiest tasks I can finish?' and it answers from all of your open tasks, ranked the same way every time. Top priorities put overdue and critical work first, then what is due soonest, then high priority, then what you already moved to today or started. 'Easiest' uses the effort level you set on each task (low, medium or high), so set effort on your tasks for the best answer; most tasks default to medium, and it will tell you honestly when fewer than five are marked low. Tasks marked Waiting are left out because you can't do them yet. It can read your tasks but not change them: move one to Today from the Tasks page or Daily Compass.",
    keywords: ["tasks", "priorities", "top three", "easiest", "quick wins", "what should i do", "assistant", "effort", "energy", "prioritize"],
  },
  {
    id: "ai-assistant-actions",
    category: "AI & Automation",
    question: "What can my AI assistant do for me, and is it safe?",
    answer:
      "It can also create contact forms, booking links, extra contact fields and SOPs for you, change an existing one (say what to change; the Approve card shows before and after, and Undo puts the old values back), and list your businesses and segments. The AI Business Guide card on your dashboard now works the same way, with the same Approve step. It can also add or change your offers and prices, and record an income or expense entry in your finance ledger. Every one of these waits for your Approve first, and most have an Undo. To see everything it has prepared for you and what you decided, open Settings, then the AI Assistant tab, and click \"What your assistant has done\". Under any answer you can tap a thumbs up or thumbs down (with an optional note about what was wrong), which helps us improve it. Beyond answering questions, your assistant can do work in your own account. Ask it to: tag or untag contacts and add a contact; create or change tasks (priority, effort, due date, move to Today); create an outreach pipeline, add people to it and move them between stages; add a deal to your Sales Pipeline; write a broadcast email or an email campaign as a DRAFT; write social posts and add them to your Content Calendar; draft a section of your Business, Marketing, Sales or Forecasting plan from your assessment answers; or create a page in your own left menu (under MY PAGES), keep it updated and delete it when you are done with checklists, tables, notes and links. Every change shows you a preview first and nothing happens until you press Approve. Press Edit to say what to change (it brings back a corrected preview), or Cancel to throw it away. Most things can be undone with one click afterwards. You can also ask it to delete a page it built. It only ever works in your own account, and a team member can only do what their role allows. Emails are only saved as drafts: it never sends, schedules or turns on an email or message, and it never publishes a post right now. You review and send from Campaigns & Broadcasts yourself. It cannot yet do everything in the Suite; if it can't, it will say so and offer the closest thing.",
    keywords: ["assistant", "ai", "do things", "tag contacts", "create pipeline", "draft email", "create page", "content plan", "approve", "safe", "actions", "build", "automation", "write my plan", "plan section"],
  },
  {
    id: "ai-assistant-plans",
    category: "AI & Automation",
    question: "Can my AI assistant write my business, marketing or sales plan?",
    answer:
      "Yes, one section at a time. Ask it, for example, 'write my Ideal Client section' or 'fill in the empty sections of my Sales Plan'. It first looks at the plan to see what is empty, then drafts the section from your Brain, Soul, Profit and Command Shift answers and what you have told it. You see the full new text before anything is saved: press Approve to save it, Edit to tell it what to change, or Cancel. If the section already has your own writing, the preview warns you that it would be replaced (or it can add to the end instead), and Undo puts your old text back. When your assistant writes a section it fills that section's question fields in the same approval, and the preview lists them. For sections written earlier with empty fields, ask it to 'fill in the fields from my text': it reads what the section already says and fills only the empty fields (never overwriting an answer), with one approval for the whole plan. Undo reverses either. If a section already has text, your assistant first asks whether to replace it or add to it, so it never overwrites your writing by surprise. After each section you approve, your assistant names the next empty one: say 'next' and it drafts it, so you can move through a whole plan one approval at a time. The plan page you have open updates by itself the moment you approve or undo, no refresh needed. Saved drafts are marked 'Drafted by' your assistant in the plan builder. Change the text yourself and the label becomes Edited; press Mark section complete when you are happy with it and it shows Complete (Reopen undoes that). It never invents facts your assessments don't give, and it keeps private Soul answers out of your plans unless you ask. Completing plan sections also raises your Marketing and Sales readiness in your scores, the same as writing them yourself.",
    keywords: ["write my plan", "business plan", "marketing plan", "sales plan", "forecasting plan", "plan section", "ideal client", "draft plan", "assistant", "assessments", "fill in my plan"],
  },
  {
    id: "gs-my-pages",
    category: "Getting Started",
    question: "What are My Pages in the left menu?",
    answer:
      "My Pages are pages you add to your own menu: a tracker, a checklist, a client list, a plan, notes. Ask your AI assistant to create one (for example 'make a page called Podcast Launch with a checklist and a guest tracker') and approve the preview, and it appears under MY PAGES in the left menu. A page can hold headings, text, highlighted notes, checklists, tables and links, and every page automatically uses the Command Suite look (Cormorant Garamond headlines, indigo and gold, raised cards), whoever builds it. You can edit everything on the page yourself, add or delete blocks, and ask the assistant to add to it or update it later ('tick off episode 3, add Dana to the guest tracker'). To remove a page, ask the assistant to delete it (you approve first, and can undo right after), or open the page and use Delete this page at the bottom. Pages are private to your account. Connecting a page to the rest of the Suite: ask your assistant to add links to other parts of your Command Suite ('add links to my Tasks page and my Content Calendar'); they open right where you are, one click away. You can link your own pages to each other the same way. Filling a page from your Suite data: your assistant can see your tasks, scores, income against your goals, calendar, pipeline and assessment answers, so you can ask it to build a page from them ('make a Growth Tracker page with my scores and this month's income against my goal') or to refresh one later ('refresh my Growth Tracker page'). Each refresh is a preview you approve, and the page shows the date its figures were taken. Good to know: pages are snapshots. They do not update by themselves when a task is finished or a score changes, and they cannot refresh on a schedule. To keep a page current, ask your assistant to refresh it whenever you want the latest figures (a weekly habit works well, for example during your Monday planning). For numbers that are always live, use the Suite page itself (Tasks, Finance, Progress and so on), and link to it from your page.",
    keywords: ["my pages", "custom page", "new page", "left menu", "tracker", "checklist", "table", "create a page", "link page", "connect page", "update page", "refresh page", "automatic", "auto update", "populate"],
  },
  {
    id: "gs-menu-arrange",
    category: "Getting Started",
    question: "Can I rearrange the left menu?",
    answer:
      "Yes, two ways. Drag a whole SECTION (Daily Operations, Clients & Sales, Marketing and so on) by the small grip that appears to the left of its heading when you hover, and drop it where you want it. Or drag a single page within its section by the grip on its right. You can also click a section heading to fold it, and with the keyboard, focus a section's grip and press the up or down arrow. Your order is saved to your account, so it is the same on every device and for your team, and you can change it any time by dragging again. 'Reset menu order' at the bottom of the menu puts it back to the standard order.",
    keywords: ["left menu", "navigation", "sections", "drag", "rearrange", "reorder", "move section", "sidebar", "order"],
  },
  {
    id: "ai-assistant-popout",
    category: "AI & Automation",
    question: "Can I keep my AI assistant open while I work on another page?",
    answer:
      "Yes. On the AI Assistant card on Executive Home, click Pop out. Your assistant floats over whatever page you open next, so you can work on a task and ask for help side by side, and it knows which page you are on. Drag it by its title bar, resize it from the corner, minimize it to a small button, or press Bring back to Executive Home (or the X) to put it back. It is the same conversation in both places, so nothing is lost.",
    keywords: ["pop out", "popout", "float", "floating", "assistant", "side by side", "keep open", "window", "minimize"],
  },
  {
    id: "ai-assistant-wrong-advice",
    category: "AI & Automation",
    question: "My assistant told me to do something I already finished. What do I do?",
    answer:
      "Your assistant reads your account fresh every time you ask, so it should know what you have completed. If an answer still looks out of date, click 'New conversation' on the AI Assistant card (your old one is saved, and your assessments and data are untouched) and ask again. If it is still wrong, send us what it said from Help → Contact Support, or with the light bulb, and we will fix it for everyone.",
    keywords: ["wrong", "outdated", "already did", "stale", "assistant", "clear memory", "new conversation", "past conversations", "incorrect", "mistake", "repeat"],
  },
  {
    id: "gs-contact-support",
    category: "Getting Started",
    question: "How do I contact support, and how fast will I hear back?",
    answer:
      "Click the lifebuoy icon in the top-right corner (or open Help → Contact Support). Fill in the form and we reply within 24 hours on business days (Monday to Friday, 9am to 5pm Mountain). You also get an email when we reply, and you can read and answer the conversation on the same page under My requests, where each request shows Open, In progress, Waiting or Resolved. You can email support@lccommandsuite.com too. Further down the page, Suggestions and General Feedback are shared boards: post an idea or a thought with the Share buttons, and thumbs-up the ones you want too. VIP members have priority support with 4-hour response times, plus an urgent line: text or WhatsApp \"URGENT\" to (720) 987-2080 (VIP members only). Command Suite Office Hours is the live call for anything tech related.",
    keywords: ["support", "contact", "help", "email", "lifebuoy", "response time", "urgent", "vip", "ticket", "request", "hours", "whatsapp", "text"],
  },
  {
    id: "gs-whats-new",
    category: "Getting Started",
    question: "Where can I see what's new, what's been fixed, and answers other clients got?",
    answer:
      "Open Help → Contact Support (the lifebuoy icon) and scroll down. 'What's new' lists the updates and fixes we have made, newest first, so when you report something you can watch for the fix there. 'Recently answered' shows questions other clients asked and how we resolved them, with names removed, so your answer may already be there before you write in. Above them are the Suggestions and General Feedback boards, where you can vote for what you want built next.",
    keywords: ["what's new", "whats new", "updates", "fixes", "changelog", "release", "recently answered", "resolved", "support log", "new features"],
  },
  {
    id: "ba-assessment-flow",
    category: "Business Alignment",
    question: "What happens when I finish an assessment, and how do I know which is next?",
    answer:
      "When you finish Brain, Soul or Profit, the Suite points you straight to the next one you have not done. On the Assessments page each card shows Start, Continue or Completed, and the 'Complete the Full Assessment' card at the bottom reflects what is already done and what is outstanding. Once all three are complete, your Business Health Score, your three next moves, your Growth Roadmap and your Alignment Profile are all built from your own answers. The Assessments page also has your Quick Pulse check-in to track progress over time.",
    keywords: ["assessment", "next assessment", "complete", "finished", "brain", "soul", "profit", "full assessment", "progress", "completed"],
  },
  {
    id: "dr-compass-layout",
    category: "Daily Rhythm",
    question: "Can I rearrange or collapse cards on the Daily Compass?",
    answer:
      "Yes. Hover over any Daily Compass card and drag it by its grip to move it, including into empty space; the cards fill the gaps. Today's Focus spans the full width and starts collapsed so the page is calm: click it to open it, and it shows with a white background when collapsed so you do not overlook it. Quick Actions sits above it. Your layout is remembered in that browser.",
    keywords: ["daily compass", "drag", "rearrange", "collapse", "today's focus", "layout", "cards", "quick actions"],
  },
  {
    id: "dr-schedule-future",
    category: "Daily Rhythm",
    question: "Can I see my schedule for future days on Executive Home?",
    answer:
      "Yes. Today's Schedule shows today's events from the calendars you have connected. Use the arrows on that card to move forward to future days (and back again). The coaching calls card has This week and Next week tabs, so you can plan the following week's calls ahead of time.",
    keywords: ["schedule", "future", "next day", "arrows", "calendar", "tomorrow", "upcoming", "today's schedule", "next week"],
  },
  {
    id: "ai-content-calendar-nav",
    category: "Content & Social",
    question: "Where is the Content Calendar in the menu?",
    answer:
      "In the left menu, Content Calendar is the first page in the Marketing section. It opens the same calendar you reach from the Daily Compass, where you plan and schedule your posts.",
    keywords: ["content calendar", "menu", "navigation", "left menu", "daily operations", "social", "posts", "calendar"],
  },
  {
    id: "as-appearance",
    category: "Account & Settings",
    question: "How do I change the theme, text size or menu readability?",
    answer:
      "Open Settings, then Appearance. Choose Light, Dark or System for the theme, pick a colour scheme, set the font size (small, medium or large) and turn on compact mode if you want more on screen. The left menu text follows the font size you choose, so a larger size makes the menu easier to read too. You can also switch Light and Dark from the account panel at the bottom of the left menu.",
    keywords: ["theme", "dark mode", "light mode", "text size", "font size", "appearance", "compact", "menu readability", "colour scheme", "color scheme"],
  },
  {
    id: "as-new-version",
    category: "Account & Settings",
    question: "Why does a bar say a newer version is ready?",
    answer:
      "The Suite is updated often. If an update goes live while a page is open, a small bar appears at the bottom saying a newer version is ready. Click Refresh now to load it. Nothing you typed is lost if you refresh after saving. The Suite checks every 10 minutes and whenever you come back to the tab.",
    keywords: ["newer version", "refresh", "update", "bar at the bottom", "refresh now", "new version", "reload"],
  },
  {
    id: "as-install-phone",
    category: "Account & Settings",
    question: "Can I put the Suite on my phone's home screen?",
    answer:
      "Yes. The Suite works as a home-screen web app. Open it in your phone's browser, then use the browser's Share or menu button and choose Add to Home Screen. Quick Capture shows the steps for your phone. It then opens full screen like an app, with shortcuts to the pages you use most.",
    keywords: ["phone", "home screen", "install", "app", "iphone", "android", "add to home screen", "mobile", "quick capture"],
  },
  {
    id: "as-business-switcher",
    category: "Account & Settings",
    question: "How do I look at just one of my businesses?",
    answer:
      "If you run more than one business in the Suite, a Business picker sits in the header at the top of each page. Choose a business and key pages (Contacts, Pipeline, Offers, Tasks and others) show only that business; choose All businesses to see everything together. Your plan decides how many businesses you can have.",
    keywords: ["business picker", "switch business", "multiple businesses", "one business", "all businesses", "business switcher", "header"],
  },
  {
    id: "fin-stripe-sync",
    category: "Finance",
    question: "What does connecting Stripe do for my finances?",
    answer:
      "When you connect your own Stripe account (Settings, then Integrations, then Stripe), the Suite pulls your Stripe payments, refunds and fees into your finance ledger every morning, so your income and expenses stay current without typing them in. You can still add or change entries yourself, and the Financial Pulse on Executive Home updates as the entries arrive.",
    keywords: ["stripe", "payments", "refunds", "fees", "finance ledger", "income", "sync", "financial pulse", "connect stripe"],
  },
  {
    id: "ba-go-deeper",
    category: "Business Alignment",
    question: "What are the Go deeper questions on each pillar?",
    answer:
      "Each of the eight operations pillars has a Go deeper link. It opens a short set of questions (47 across all eight pillars) that go further than your assessments. Your choice and rating answers are scored into that pillar, so its score gets more accurate, and your written answers feed your AI insights. You can answer a few at a time and come back.",
    keywords: ["go deeper", "pillar", "questions", "score", "accuracy", "operations pillars", "business alignment", "ai insights"],
  },
  {
    id: "ba-health-cards",
    category: "Business Alignment",
    question: "What do the Business Alignment cards show?",
    answer:
      "The cards on Business Alignment show your overall score, a radar chart across your 12 business dimensions, each dimension's own score, how your score has trended over time, and a revenue snapshot. Each card has a help page in the Help menu that explains it in plain words. Scores update when you finish an assessment or answer Go deeper questions.",
    keywords: ["business alignment", "cards", "score", "radar chart", "dimensions", "trend", "revenue snapshot", "health"],
  },
  {
    id: "archive-done-tasks",
    category: "Daily Operations",
    question: "How do I clear finished tasks off my Tasks page? Can I archive done tasks?",
    answer:
      "Open Tasks. In the Done list press Archive all done (it asks you to confirm), or press Archive on a single finished task. Archived tasks leave the lists but are not deleted: they still count toward your follow-through and your history. Press Archived (with the number) at the top of the page to see them, and Restore to put one back in Done. The Done list shows your newest 12 finished tasks first, with Show all if you want the rest. Reopening a task also puts it back on today's list.",
    keywords: ["archive", "archived", "done tasks", "completed tasks", "clear done", "long list", "tasks page", "restore task", "clean up tasks", "finished tasks"],
  },
  {
    id: "assistant-work-on-this",
    category: "Daily Operations",
    question: "Can my assistant check on a task or reminder and do the work for me? How do I get a status report?",
    answer:
      "Yes, for the work it can reach inside the Suite. On the Tasks page every open task has Have my assistant work on this, and on the Reminders page every reminder has the same link. Press it and your assistant opens, reads the whole task or reminder (not just the title), checks what it can, prepares what it can, and gives you a short summary in the chat and a clean report card on the item. The card shows what it did, the key numbers, what it prepared, and every next step with who does it (Suite runs it by itself, Assistant needs your Approve, You, or both) and whether it is scheduled, waiting for your approval or waiting on you. Anything it prepared has its own Approve, Edit and Cancel buttons right on the card (Edit lets you say what to change and it prepares a corrected one). Approve the report card once and it is saved on the task or reminder; open it later from See the assistant's report on the reminder or See report on the task. When something is finished it also prepares follow-ups: after you ask it to mark a task or reminder done, it adds one to three follow-up tasks or reminders (each its own card to approve or cancel), or asks you one short question when the next step isn't clear. What it can check: messages you logged as sent and follow-ups still waiting on your Outreach Pipelines (by platform, by day, or for one batch by date), how many people are in each stage such as Replied, plus contacts, projects, offers, forms and plans. For email campaigns (Campaigns & Broadcasts) it can also tell you who was sent which email, when each person's next email goes out, and, if you have a Microsoft 365 inbox connected, who has replied to it. What it cannot do: read LinkedIn, Instagram, Facebook or WhatsApp, read Gmail, or send messages or posts for you on its own; replies there show up only when you move that person to a reply stage in the pipeline. The one exception is starting people on one of your own email campaigns: ask it to start specific people (for example batch 3) on the campaign and it prepares a card that lists who, what is sent and when, and who was left out (already in it, unsubscribed, or tagged to skip). Nothing is sent until you press Approve, then email 1 goes out right away and cannot be unsent.",
    keywords: ["work on this", "assistant do the work", "status", "report back", "check on task", "task status", "reminder status", "mariposa", "do the work", "check replies", "report", "assistant report"],
  },
  {
    id: "text-size-appearance",
    category: "Settings",
    question: "How do I make the text bigger or smaller?",
    answer:
      "Open Settings, then Appearance, and under Display choose Font Size: Small, Medium or Large. It changes the text across every page, including the left menu, and it is saved to your account, so it follows you to other devices. On October 17, 2026 all three sizes were made one notch bigger and the smallest labels were enlarged, so Medium is now easier to read than before. If your browser or computer also has its own zoom, that works on top of this setting.",
    keywords: ["text size", "font size", "bigger text", "larger text", "smaller text", "too small", "can't read", "zoom", "appearance", "display", "accessibility", "readable"],
  },
  {
    id: "tasks-lists-today",
    category: "Daily Operations",
    question: "How does the Tasks page work? What is in Today, Overdue, In Progress, Waiting and Backlog?",
    answer:
      "Tasks is one list for everything outstanding, in lists you can fold away. Overdue holds open work dated before today. Today holds tasks dated today plus anything you drag or add there today, so it starts fresh each morning. In Progress is work you have started, Waiting is work held up by someone or something else (on each Waiting task, type who or what you are waiting on, such as a person, a review or a delivery, and pick a Check back date; it shows how long it has been waiting, and on the check-back day it comes back into Today marked Time to check), and Backlog is what is not for now: dated later or not dated yet (it moves up on its date). Done holds finished tasks. Next to the search box, press List or Cards to choose how tasks are shown: List is compact rows, Cards shows each task as a card in a grid; your choice is saved to your account. Under the Add box a count for each list shows how many tasks are in it: hover a count to see what it includes and press it to jump to that list. Drag a task into another list to move it, or open More on the task and choose a list. Reminders, project milestones, legal checklist items, recurring tasks due today, huddle to-dos and your assistant's steps for you appear in the same lists with a small label saying what they are; mark them done there and they update where they live. Below those lists the page also has a section for each of your projects, folded until you open it: press New project (beside Archived), name it, and it appears at once. Each project section lists its open tasks and has its own box to add a task straight into it; drag any task onto a project section to file it under that project (or onto No project to take it out). Every section, the six lists and each project, has a grip on its left edge: drag it to put your sections in the order you want. Your order is saved to your account, so it follows you to any device. (Project sections repeat tasks that also sit in a status list; they only show open tasks.)",
    keywords: ["tasks page", "projects on tasks", "new project", "project section", "reorder sections", "drag sections", "move sections", "overdue", "in progress", "waiting", "waiting on", "check back", "cards", "card view", "list view", "kanban", "layout", "follow up", "waiting for a reply", "backlog", "lists", "counts", "drag", "one list", "everything in one place", "fold", "collapse", "tally"],
  },
  {
    id: "tasks-notes-project-program",
    category: "Daily Operations",
    question: "How do I add notes to a task, file it under a project or a program, or search my tasks?",
    answer:
      "On the Tasks page open More on any task. The Notes and additional information box saves when you click away, and the first line shows under the task title. Project files the task under one of your Projects (it then also shows on that project's page) and Program (offer) files it under one of your offers from Offers & Packages. You can choose both when you add a task and change them any time, one task at a time. To find tasks, use the search box under the counts (it looks in titles, notes, project names and program names) and the All projects and All programs drop-downs; the counts follow your filter. Clear filters puts everything back.",
    keywords: ["notes", "note on task", "project", "program", "offer", "file task", "assign project", "assign program", "search tasks", "filter tasks", "find task", "additional information"],
  },
  {
    id: "assistant-approvals",
    category: "Daily Operations",
    question: "Where do I approve what my assistant prepared? What is Waiting for my approval?",
    answer:
      "Open Waiting for my approval in the left menu (just under Reminders). The top of the page lists every card your assistant has prepared and is waiting on you for: each one has its own Approve, Edit and Cancel, and an Open button that takes you to exactly where to read it (the form, the email series, the calendar). Nothing changes until you press Approve. The same cards show in the Travel Partner window in the corner. Typing \"I approve\" in the chat does not approve anything: press the Approve button. A problem report for support is only sent when you press Approve, and then you get a confirmation email and it shows under Help → Contact Support → My requests. Under that is your checklist of next steps from the assistant's reports. Every form, email or decision is its own item with its own Open, Edit (changes only that item) and Approve or Mark done, and Open shows the item in one reusable pop-up window so the checklist stays where it is. If you approve something in one place, the assistant window and every other copy of the card update at once. The assistant works on one thing at a time, and if the Suite itself is not working it offers to send the problem to support for you (behind Approve).",
    keywords: ["waiting for my approval", "approve", "approval", "checklist", "next steps", "assistant prepared", "pop-up window", "open", "edit", "mariposa", "cards", "report a problem", "send to support"],
  },
  {
    id: "form-preview",
    category: "Sales",
    question: "Can I see what a form looks like before I send it? How do I preview a form?",
    answer:
      "Yes. Open Contacts, then Forms, open the form and press Preview. You see what the person will see: the fields as they will be typed (dropdowns open and boxes take text, so you can try it), the button, the thank-you message and what happens after they submit. Nothing is saved when you try the preview. When you open a form from a link your assistant gave you, the preview is shown first.",
    keywords: ["form preview", "preview", "see form", "what the form looks like", "forms", "test a form", "survey preview", "thank you message"],
  },
  {
    id: "team-huddle",
    category: "Daily Operations",
    question: "How do I run a weekly team call (huddle) with an agenda and to-dos? Can my team see it?",
    answer:
      "Open Team Huddle in the left menu (Daily Operations; it shows once your account has at least one team member). Press New huddle: it starts from a timed agenda (check-in, wins, hot topics, urgent items, to-dos and owners, close, plus a Parking lot that is not timed) and any to-dos still open from the last call carry over. Everything is editable: titles, minutes, items, owners, dates, notes and the recording link. The badge shows your minutes against your time limit (30 by default) and turns red when you go over; Start runs the call on the clock section by section. Press Customize for your team to set your huddle's name, time limit, usual day and time, and to save the agenda you have shaped as the template every new huddle starts from. Under Who can open this page, add anyone by email and tick Can edit if they should change the agenda; people you have invited to your team open it from their own menu according to their role (admin and editor can edit, viewer can read). Send me a test emails the agenda only to you, so you can see what the team gets before you press Email this agenda. Any to-do can be sent to Tasks with one press. For a recorded call, paste the transcript (or upload the .txt or .vtt file from Zoom) and press Create summary and to-dos: it writes a summary, wins, decisions, hot topics and to-dos from what was said, and nothing is added until you press Add these to the to-dos. The summary uses your own AI key from Settings, so add one first if it asks.",
    keywords: ["team huddle", "huddle", "weekly meeting", "team meeting", "agenda", "meeting agenda", "team call", "transcript", "meeting summary", "action items", "weekly team call", "standup", "stand up"],
  },
  {
    id: "gs-lccs-academy",
    category: "Getting Started",
    question: "What is LCCS Academy? How do I learn the Command Suite?",
    answer:
      "LCCS Academy is training inside your Suite, at Getting Started → LCCS Academy. It opens once your three assessments are finished. There are four levels: Foundations, Working Knowledge, Advanced and Expert. Each lesson explains a part of the Suite in depth, step by step, with tips, how it affects your scores and screenshots from a sample account (press a screenshot to open it full size). It asks you to try it in your own account and answer a question, then ends with a multiple choice quiz. You need 80% to open the next lesson, and retakes are unlimited. Finish a level's exam for a Certificate of Completion. You earn Wings: 1 for each lesson passed, 1 more for answering its try-it and 5 for each exam. Your assistant reads your try-it answers so it can help you follow through. Lessons marked counts toward lift that health dimension a little once you pass the lesson and answer its try-it: 1.5% of the way toward 100 per lesson, up to 5%. It never lowers a score or creates one. Team members each have their own login and progress, and the account owner and admins can see everyone on the People tab.",
    keywords: ["academy", "lccs academy", "training", "course", "lessons", "quiz", "exam", "certificate", "wings", "learn", "train my team", "try it", "how do i learn"],
  },
  {
    id: "gs-welcome-overview",
    category: "Getting Started",
    question: "Is there a picture of the whole Command Suite? What is the Welcome Overview?",
    answer:
      "Yes. Open Getting Started in the left menu and press Welcome Overview (just under Starter Guide). It opens a short picture tour as a PDF in a new tab: a welcome note from Babs, a brain map of the whole Suite, your first 30 days, one page for each of the ten areas (Coaching, Support & Community; Alignment & Health; Run Your Day; Your AI Assistant; Plans & Goals; Clients & CRM; Sales & Outreach; Your Money; Meetings & Team; Systems & Operations) with what it is, where to find it and where to start, then life after day 30 and your first steps. You can open it before your assessments are finished, and save or print it from the PDF window.",
    keywords: ["welcome overview", "overview", "brain map", "mind map", "map of the suite", "tour", "what's in the suite", "all features", "first 30 days", "after day 30", "welcome pdf", "getting started"],
  },
  {
    id: "lc-volant",
    category: "Daily Operations",
    question: "How do I turn a recording or transcript into a report? What is LC Volant?",
    answer:
      "Open LC Volant in the left menu (Daily Operations, under Time) and press New report. 1. Pick one of 21 templates: Coaching Sessions, Mastermind Sessions, Group Coaching Sessions, Team Meetings, Consultations, Brain Dumps, Conferences, Workshops I Lead, Workshops I Attend, Speaking Engagement Planning, Retreat Planning, Client Kickoff Calls, Strategy & Planning Sessions, Podcasts & Interviews, Webinars & MasterClasses, Partnership & Collaboration Calls, Vendor & Contractor Calls, Client Success Interviews, Hiring Interviews, Networking & Coffee Chats, or Advisor & Investor Meetings. 2. Add a name, the date and, if the session was with someone, pick them from your contacts so the report is saved on their record. 3. Tick the box that everyone agreed to be recorded, then press Record now to record right in the Suite (your microphone; tick the box to also record an online call in another Chrome or Edge tab, pause or resume any time, and press Stop and transcribe when you finish, keeping the page open meanwhile), upload a recording (video or audio from Zoom, your phone, a camera or any recorder, up to 2 GB), transcribe one of your Zoom cloud recordings from the Zoom cloud recordings box once Zoom is connected (or tick Pick up new recordings automatically, optionally only for meetings whose name includes words you choose; your recordings stay in Zoom), or upload a transcript file (.txt, .docx, .pdf, .vtt, .srt or .md) or paste the text. A recording transcribes in a few minutes; you can leave the page and the bell tells you when it is ready. Then name each voice (their first words are shown to help) and press Use this transcript, or download a captions file (.srt) for your videos. The recording itself is deleted as soon as it is transcribed; only the text is kept. Each account can transcribe 10 hours of recordings a month. 4. Press Write my report (it uses your own AI key from Settings). Every action item has its own Add to Tasks, Set a reminder and Add to calendar (your connected Google or Microsoft calendar), plus Edit and Remove, and nothing happens until you press a button; add your own items with Add an action item. Each action item is marked For you (the coach) or For the client, and the report keeps the two lists apart; press For you or For the client to move one. To send the report to your client, press Preview & email to client: you see exactly what they get, edit your message, choose whether to include the session summary, their next steps and (off by default) what you will do, then press Send. It goes from your own connected Gmail or Microsoft 365, your private notes are never in it, and the report says when it was emailed or why it did not send. A full copy of every new report (your private notes and your own tasks too, with a link back) is emailed to your own inbox as soon as it is written; Names has a box to turn that off. Leave Put their next steps on their private client page ticked and each of your client's tasks is added to their client portal as homework they tick off, and the email links to that page. The report must be saved on a contact who has an email address, and on that contact's record the report is listed and the timeline links back to it. Copy report copies it without private notes, and Copy draft copies the recap draft; nothing is emailed unless you press Send. Press Names to call the page and each template whatever fits your business. The report is written from the whole transcript (up to about 60,000 words, several hours); a longer one is refused so you can split it in two rather than being cut short. A report made without a client can be saved on one later: press Preview & email to client and pick them.",
    keywords: ["lc volant", "volant", "transcript", "transcribe", "transcription", "recording", "record a meeting", "video", "audio", "voice memo", "meeting notes", "session notes", "coaching notes", "report", "summary", "action items", "captions", "srt", "subtitles", "zoom recording", "otter", "plaud", "notetaker", "note taker", "record", "record now", "microphone", "connect zoom", "zoom cloud recording", "automatic"],
  },
  {
    id: "client-portals",
    category: "Sales",
    question: "How do I give a client their own portal? What is a Client Portal?",
    answer:
      "Open Client Delivery, then Client Portals (or press Open their portal on any contact). Pick the client and press Create their portal, then Email them the link. The link is private to them, so there is no password; if they lose it they can get it again at lccommandsuite.com/portal. Their portal shows your business name and logo and: their package with sessions left (a session is used when you mark their booking Attended in Calendars; use - and + to adjust by hand), upcoming bookings with Book buttons for the package's calendars, invoices to pay, the LC Volant session notes you choose to share (press Share in portal; your private notes and drafts never show), homework they tick off, goals, files and links (they can share files with you too, up to 50 MB) and messages. When you write, they get an email; when they write, you get an email and a bell notice. Turn off or New link stops the old link at once. To change how one client's portal looks, press Customize on their card: pick colors (presets or any color), a font style, the heading (use {first} for their first name), your account logo or a logo just for them, an optional banner image, and which sections show, what they are called and in what order. Use as my default for new portals makes every new portal start with that look; Reset to my default puts it back. Your assistant can tell you how a client's portal stands (sessions left, last opened, homework and goals, unread messages) and add homework or a goal to their portal for your approval; it never emails the portal link for you. A new portal starts in the Command Suite brand look (indigo, a thin gold line, ivory), and Customize changes it. A client who is signed in to their own Command Suite with the email you have for them sees Add to my task list under each open homework item: their choice, one task added to their own list (never yours), and ticking it in either place ticks both. A client without an account just ticks it off in the portal.",
    keywords: ["client portal", "portal", "client page", "private link", "client login", "sessions left", "package", "session count", "homework", "client files", "share notes", "messages", "client messages", "attended", "customize portal", "portal colors", "portal logo", "banner", "rename sections", "portal look", "branding"],
  },
  {
    id: "receipt-photo",
    category: "Daily Rhythm",
    question: "Can I snap a photo of a receipt instead of typing the expense?",
    answer:
      "Yes. Open Finance, then Expenses, and press Snap a receipt (on a phone it opens the camera; on a computer pick a photo). Your assistant reads it with your own AI key and fills in who you paid, the date, the total, a category (one of yours when it fits) and what it was for. Nothing is saved until you check the fields and press Add; if part of the receipt was hard to read, it tells you to check every field. The photo is kept with the expense: the small document icon on the expense opens it. Photos can be JPG, PNG or WebP, up to 8 MB.",
    keywords: ["receipt", "receipts", "photo", "snap", "scan receipt", "camera", "expense", "upload receipt", "read receipt", "bookkeeping"],
  },
  {
    id: "contractor-1099",
    category: "Daily Rhythm",
    question: "Who do I need to send a 1099 to? Where are my contractor totals?",
    answer:
      "Open Finance, then Tax Preparation, and press 1099 contractor totals (or go to lccommandsuite.com/finance/1099). Pick the year. Everyone you paid shows with their total, taken from the Paid to name on your expenses (expenses with no Paid to are totaled separately so you can fill them in). Tick Contractor for people or businesses you paid for work who aren't employees, W-9 on file once you have their form, and Only by card / PayPal if you never paid them any other way (those payments are reported by the card company, not you). Contractors you paid $2,000 or more in 2026 ($600 or more through 2025) are marked Likely needed, with a reminder if you still need their W-9; 1099-NEC forms are due by January 31. Download for my accountant gives a spreadsheet. Your assistant can also tell you who is close to or over the amount. This is a guide for your accountant, not tax advice.",
    keywords: ["1099", "1099-nec", "contractor", "contractors", "w-9", "w9", "year end", "tax", "who to send 1099", "vendor totals", "paid to"],
  },
  {
    id: "time-tracking",
    category: "Daily Rhythm",
    question: "How do I track my time and see how full my week is?",
    answer:
      "Open Time in the left menu (Daily Operations, under Projects). Pick a client, project or task if you like, say what you're working on, and press Start; press Stop when you finish (starting a new timer stops the one running). Forgot to start it? Use Add time by hand. Each entry can be billable or not, with an hourly rate: set a default rate and rates for particular clients under Capacity and rates, and new entries use them. The page shows this week's hours against the hours you want to work (set under Capacity and rates), billable hours and their value, totals by client and by project, and every entry by day, where you can fix the minutes, switch billable, or delete. Use the arrows for other weeks, tick Only my time to see just yours, and Download CSV for your records or invoicing. Each team member tracks their own time. If you have a team, Team work logs near the bottom of the page has its own week arrows (Sunday to Saturday) and a card for you and one for each team member with total time and time on each project for the week. Click a card to open that person's day by day: their shift, what they logged, the tasks they finished and a running Week so far total (approve or send back a day in Work Log). Your assistant can tell you this week's or last week's hours against your capacity, the billable value and the hours by client and project, and add time you already worked for your approval.",
    keywords: ["time", "time tracking", "timer", "hours", "billable", "hourly rate", "capacity", "timesheet", "track time", "how many hours", "retainer"],
  },
  {
    id: "work-log",
    category: "Daily Rhythm",
    question: "How do my part-time or virtual team members log their hours and what they did?",
    answer:
      "Open Work Log in the left menu (Daily Operations, just under Time). A team member presses Clock in when they start, then adds a line for each thing they did: what it was, how many (a count, not hours), what they counted (such as DMs or posts), how long it took (hours and minutes), and the project it belongs to (required when the account has projects) and a task if there is one. Under Did anything get in the way? they note challenges, and they say who they asked for help and who helped. They press Clock out when they finish, check their lines, and press Submit for review. You see each submitted day under Waiting for your review and press Approved, or Send back with a note saying what to change. Each team member sees only their own days and never any pay. You see everyone's days, week totals for hours, things done, challenges noted, help still waiting and estimated pay, can choose a person under Show, and can Download CSV. Under Hourly rates and weekly goals you set each person's rate (leave it empty for someone paid a flat amount); a new rate applies to every day not yet approved, and approved days keep the rate they were approved at. You can also type a weekly hours goal for a person and press Save goal: that person then sees their own progress toward it (such as 6h 30m of 10h) at the top of their Work Log, and you see everyone's under Weekly hours goals, with how far short they are, for the week on screen. Every Friday at 2:00 PM Mountain you also get a reminder (bell and email, to you only) if anyone is short of their goal; the team member is not told, and nothing is sent when everyone is on track. To let someone use it, open Settings > Team > Access and give them the Work Log area with edit access. If someone forgot to clock out, they open Fix clock times on their shift and enter the time they really finished. The Hours summary at the top of Work Log (account owner only) shows the month's hours so far (arrows for other months), last week's hours (Sunday to Saturday), the hours waiting for your review, a running total week by week, and a card for you (from your Time page) and one for each team member with hours on each project. Click a card to open that person's reports underneath. Your own hours and client billing stay on the Time page. Stepping away? Press Take a break to pause the clock and Back from break to resume; break time is not counted in the hours.",
    keywords: ["work log", "clock in", "clock out", "timesheet", "shift", "hours worked", "daily report", "virtual assistant", "part time", "employee hours", "approve hours", "team hours", "what did you do today", "challenges", "help requested"],
  },
  {
    id: "out-of-office",
    category: "Account & Settings",
    question: "How do I set my away dates (out of office)?",
    answer:
      "Open Settings, then Out of office. Pick your first and last day away and, if you like, write a note for clients (leave it blank and they see: I'm away and back on (the day after your last day). I'll reply when I'm back.). Then choose what the Suite does while you're away: Close my booking pages on those dates (no one can book a time on those days and your booking pages show your note), Answer portal messages for me (a client who writes in their portal gets your note back once per trip; you still get their message) and Pause my reminder emails (your daily alerts, task reminders and to-do emails stop until you're back). Press Set my away dates. Everything your clients have signed up for keeps running: campaigns, event emails, booking reminders and Client Care. Press I'm back (turn off) to end it early. Email sent straight to your Gmail or Outlook inbox needs that inbox's own vacation responder. You can also just tell your assistant your away dates and approve the card it prepares.",
    keywords: ["out of office", "away", "vacation", "holiday", "time off", "away dates", "auto reply", "autoreply", "pause bookings", "block dates", "away message"],
  },
  {
    id: "year-in-review",
    category: "Daily Rhythm",
    question: "Where can I see my year at a glance and share it?",
    answer:
      "Open Year in Review in the left menu (Alignment & Systems) and pick the year. It gathers what is already in your Suite: income, expenses and net with your best month and a month-by-month chart (from Finance), new customers and new contacts, sessions held and hours, events and sign-ups, program members, tasks finished and goals reached, your business score at the start and end of the year, and up to three testimonials your clients agreed to share. Press Make a share link to share it with a private link; income, expenses and net stay hidden on the shared page unless you tick Show income, expenses and net. Stop sharing turns the link off at once. Your assistant can also tell you how your year is going.",
    keywords: ["year in review", "annual review", "year end", "wrapped", "my year", "yearly summary", "share my year", "best month", "annual report"],
  },
  {
    id: "events",
    category: "Sales",
    question: "How do I run a webinar, MasterClass, workshop or challenge? What is Events?",
    answer:
      "Open Marketing, then Events. Type a title, choose Live event or Challenge and press Create. Fill in the page (title, subtitle, description, host name, color and web address), then the date and time, length and your own join link (Zoom, Google Meet, Teams or any link) for a live event, or the number of days, Day 1 (or each person starts the day after they join) and the daily email time for a challenge, and write each day. Press Open for sign-ups and share the sign-up link (lccommandsuite.com/e/your-event). On a phone, a button near the top of the page takes people straight to the form. Everyone who signs up gets a confirmation from your own email address with an add-to-calendar link, reminders the day before and an hour before, and lands in Contacts tagged registered-your-event. Challenge days go out by email at the daily time and open on each person's private challenge page, where they tick days off. After a live event mark each person Attended or Missed (they are tagged attended- or missed-), paste the replay link, set how many hours it stays up (optional) and press Email the replay to everyone; a reminder goes out about 12 hours before it closes. Choose a follow-up campaign to start when the replay goes out or the challenge ends. Set up Contacts > Email sending first. Paid tickets come once payments are on. Your assistant can tell you how many signed up, who attended or missed and whether the replay went out, and draft a new live event or challenge (with each challenge day written) for your approval. It stays a draft: nobody can sign up and nothing is emailed until you press Open sign-ups.",
    keywords: ["event", "events", "webinar", "masterclass", "workshop", "challenge", "registration", "sign-up page", "reminder", "replay", "attendance", "zoom link", "live event", "5-day challenge"],
  },
  {
    id: "agreements-esign",
    category: "Sales",
    question: "How do I send an agreement or proposal for e-signature? What is LC Plume?",
    answer:
      "LC Plume is the Suite's own e-signature for agreements and proposals. Open Clients & Sales, then LC Plume. Choose Agreement or Proposal, start from a blank page or a template (four starter templates: coaching agreement, contractor agreement, NDA and proposal, written in plain words; have your attorney review any template before you use it), pick who it's for if you like, and press Create. Write or edit the text (a line starting with ## becomes a heading), or upload a PDF (signatures go on a page added at the end) or a Word file (it becomes text you can edit). Put anything to fill in between double braces, like {{Start date}}; the Fill in the blanks box lets you fill each one, and every blank must be filled before sending. Add the signers in order (each needs a name and email; move them up or down), tick I sign too if you sign last, add an optional note and a sign-by date, and for a proposal an amount or offer. Press Send for signature. Each signer gets an email with a private link, confirms a 6-digit code sent to their email, agrees to sign electronically, then types or draws their signature (or declines with a reason). When everyone has signed, everyone gets the signed PDF with a signature page and a certificate of completion, and the contact's timeline notes it. Reminders go out after 3 days; you can Remind now, Void (old links stop working) or Make a copy, and every step shows in the Audit trail. Resend any agreement at any time: on the list, press Resend on one that is out for signature (the person waiting gets a fresh private link and the old one stops working) or Email signed copy on one that is finished; inside the agreement you can also send it to a different email address if the first was wrong. When it is your turn to sign, the agreement shows Needs your signature and a Sign now button, so you never have to find the email: press it and sign. The list shows agreements A to Z with voided ones last. Each person's contact record lists their agreements, with a Download signed PDF button. Save as my template keeps your own wording for next time. Your assistant can also tell you who has signed and draft one for you to check and send.",
    keywords: ["lc plume", "plume", "agreement", "agreements", "contract", "contracts", "proposal", "proposals", "e-signature", "esignature", "e-sign", "sign", "signature", "docusign", "nda", "contractor agreement", "coaching agreement", "certificate of completion", "resend", "countersign", "sign now", "send again"],
  },
  {
    id: "landing-pages",
    category: "Sales",
    question: "How do I make a landing page (opt-in, webinar, sales, book a call) or a link page for my bio?",
    answer:
      "Open Marketing, then Landing Pages. Type a page name if you like and pick a template: Opt-in (a freebie sign-up on one of your forms; sign-ups land in Contacts with that form's tags and campaign), Webinar or event (people save their seat for one of your Events right on the page and get its emails), Sales page (your offer's name and price with a Buy button to the offer's payment link, or a link you paste) Book a call (your booking calendar right on the page; a paid booking page shows a button instead) or Link page (one page of buttons for your Instagram, Facebook or LinkedIn bio). Choose the form, event, offer or booking page it uses. For a Link page, add your photo, your name and one line, then press Add a button for each place you want people to go, with the words and the address; the first button is your main one, and you can reorder or remove them. Put the page's address in your bio. To have your assistant write it, add a few notes (who it's for, the tone) and press Draft the words: it writes from your offer or event using your own AI key and never makes up results or testimonials; press Use on each part you want (or Use all), then Save. Change any words yourself, add testimonials (pick from your Testimonials shared with consent, or type them) and questions, pick colors, a font style and a main image, and see it in the live preview. Press Publish: the page is live at lccommandsuite.com/go/your-page and, if you set up your own short-link domain, at yourdomain/your-page too. Each page shows visits, sign-ups (or registrations, bookings, Buy clicks or taps) and the rate for the last 30 days and all time, and a Link page shows the taps on each button. Running ads? Paste your Meta pixel ID under Ads tracking. Unpublish takes it offline; Duplicate copies it; Archive puts it away. You can also ask your assistant in chat to draft a page (it saves a draft for you to check and publish) or to tell you how your pages are doing.",
    keywords: ["landing page", "landing pages", "link in bio", "bio link", "link page", "linktree", "beacons", "opt-in page", "squeeze page", "lead magnet", "freebie", "webinar page", "registration page", "sales page", "book a call page", "funnel", "page builder", "meta pixel", "conversion rate"],
  },
  {
    id: "course-bridge",
    category: "Sales",
    question: "I still sell on Kajabi, Teachable, Thinkific or Payhip. Can those sales come into the Suite?",
    answer:
      "Yes, while you move your courses into the Suite. Open Courses & Memberships and press Bring your buyers over (or go to lccommandsuite.com/course-bridge). Pick your platform and press Connect: you get a private address and the steps to paste it into that platform (Payhip: Settings > Developer > Webhooks; Kajabi on the Growth or Pro plan: an outbound webhook for Purchase; Teachable on the Growth plan or higher: Settings > Webhooks; Thinkific: Settings > Code & analytics > Webhooks; anything else through Zapier or Make). Press Send a test sale to see one arrive from the test person Eloise. From then on every sale adds or updates the buyer in Contacts (tagged customer, from-the-platform and bought-the-product) with a note on their timeline, and records the money in Finance as Course sales; a refund takes it back out. Each product appears under Products after its first sale, where you can add tags, start a campaign and give the buyer a seat in one of your Suite courses (they get their portal link). A refund removes their seat in the Suite course, and a cancelled subscription on the platform ends the matching Suite membership. Keep the address private; Pause or Disconnect stops it.",
    keywords: ["kajabi", "teachable", "thinkific", "payhip", "zapier", "make", "bridge", "import buyers", "move my course", "migrate", "course platform", "webhook", "sales from another platform"],
  },
  {
    id: "programs",
    category: "Sales",
    question: "How do I build a course, membership or group program? What is Courses & Memberships?",
    answer:
      "Open Client Delivery, then Courses & Memberships. Under Make a new… choose Self-paced course (people start any time; each lesson can open a set number of days after they join, and you can set an access length such as 365 days), Membership (ongoing access to a growing library for as long as they're a member; if their monthly payment is cancelled, access ends on its own) or Group program (a group that starts together, with lessons that open on dates). Name it and press Create. Add lessons with text, a video link (YouTube, Vimeo, Loom), another link or a file, and group them under module names. For a course or membership, Opens after sets how many days after joining a lesson opens (empty = right away); Not before keeps it closed until a date. Choose the offer it's sold as: once payments are on, anyone who buys that offer joins automatically and gets their portal link; you can also add members from Contacts. Members see everything in their own client portal, tick each lesson Mark complete and watch their progress bar; you see each member's progress (lessons done and percent) on the member list. Add a finish message they see when every lesson is done. Group programs also have live sessions with join links, group homework, a group conversation (first names only; you can turn it on for any type) and shared LC Volant group notes. Archive hides it from members. Your assistant can start one for you: ask it for a course outline and it prepares the course with modules and lessons for you to approve, and it can tell you who is behind or finished. It can also add a contact to a course or program for your approval; that never emails them, so press Send portal link afterwards if you want them to get their link.",
    keywords: ["course", "courses", "membership", "memberships", "online course", "self-paced", "drip", "drip content", "modules", "lessons", "progress", "completion", "program", "programs", "cohort", "group program", "group coaching", "mastermind", "kajabi", "teachable", "thinkific", "members", "access"],
  },

  {
    id: "client-care",
    category: "Sales",
    question: "How do I check in with my clients automatically? What is Client Care?",
    answer:
      "Open Client Delivery, then Client Care. Everything is written and loaded switched off; turn on each piece you want: a 30-day check-in (30 days after someone becomes a client), a quarterly pulse (every 90 days), an exit survey (when you tag someone former-client) and Quiet clients (a task for you when a client has had no bookings, payments, emails or notes for 2 weeks; nothing is emailed automatically, and you can start the 3 ready quiet-client notes for them yourself). A client is anyone tagged client or customer (payments through the Suite add customer). Emails go from your own address with your own sign-off, so set up Contacts > Email sending first. Read or edit every email and form from the links on each card. Your assistant can tell you which pieces are on and which clients have been quiet for two weeks or more. Switching a piece on or off stays your own choice on the Client Care page.",
    keywords: ["client care", "check-in", "check in", "survey", "pulse", "quarterly", "exit survey", "former client", "quiet client", "client feedback", "retention", "nps"],
  },
  {
    id: "get-paid-in-suite",
    category: "Finance",
    question: "How do I get paid inside the Suite? How do I send an invoice or a payment link?",
    answer:
      "Go to Settings, then Integrations, then Stripe, and press Connect with Stripe. Sign in to your own Stripe account (or make one) and press Connect. Your money goes straight to your own Stripe account and then to your bank; LifeCharter never holds or processes it, and the Suite adds no fee (Stripe's own card fees apply, see stripe.com/pricing). Then open Money, then Payments & Invoices and press New invoice: pick a contact, an amount, what it is for, whether it is paid in full or split into 2 to 24 monthly payments, and when it is due. Stripe emails them a secure pay page, and you can also Copy pay link. For a product, press Create payment link on its card in Offers & Packages (paid in full, monthly, or a payment plan of a set number of payments that stops itself) and share the link anywhere or put it on a landing page. Calendars can also ask for full payment or a deposit when someone books. Each payment appears on Payments & Invoices, on the person's contact record and timeline, tags them customer, marks their open deal Won, and adds the income and Stripe's fee to Finance. To refund, open the payment in your own Stripe dashboard; the Suite updates by itself and records the refund in Finance. Your assistant can list payments and prepare an invoice or payment link for you to approve. Only the account owner or a team admin can manage payments.",
    keywords: ["payments", "invoice", "invoices", "payment link", "get paid", "stripe", "connect stripe", "payment plan", "deposit", "paid booking", "refund", "send invoice", "accept payments", "charge", "payments and invoices"],
  },
  {
    id: "quickbooks-connection",
    category: "Finance",
    question: "Can I connect QuickBooks to the Suite? Is there a QuickBooks integration?",
    answer:
      "Not yet. A direct QuickBooks connection is in process: LifeCharter is applying to QuickBooks (Intuit) for access, and it cannot connect to anyone's real QuickBooks until that is approved. The QuickBooks card in Settings, then Integrations, is a placeholder for now and does not sync anything, so please do not rely on it. Until it is live, keep QuickBooks as your books and use the Suite alongside it. Open Finance, then Import, and upload a bank or card statement or a CSV export from QuickBooks; the Suite reads it into income and expense entries (this uses your AI key, and you can set the currency, for example CAD). For the occasional entry, use Finance, then Expenses, then Add expense. To take numbers the other way, Finance has a CSV export by period (date, type, category, description, amount, currency) that you or your bookkeeper can bring into QuickBooks. You will be told here and in What's New when the connection is ready.",
    keywords: ["quickbooks", "quickbooks online", "qbo", "intuit", "accounting software", "bookkeeping", "bookkeeper", "sync", "connect quickbooks", "integration", "xero", "import transactions", "export", "accountant", "books"],
  },
  {
    id: "currency-usd-cad",
    category: "Finance",
    question: "Can I work in Canadian dollars? How do I keep US and Canadian dollars separate?",
    answer:
      "Yes. Go to Settings, then Integrations, then Currency, and choose US dollars (USD) or Canadian dollars (CAD) as your main currency. New offers, invoices, bills, income and expense entries, booking prices, deals and agreements start in your main currency, and you can switch any single one to the other currency with the USD/CAD picker next to its amount. Stripe charges each offer, payment link, invoice or paid booking in that item's own currency. The two currencies are always kept separate: every total in Finance, Pipeline and Payments shows your main currency, with the other currency on its own line marked Kept separate, and the Suite never adds them together or converts one into the other. Changing your main currency never changes anything you already entered. To be paid in Canadian dollars without conversion, connect a Canadian Stripe account (a Canadian business and bank account); a US Stripe account can charge in CAD, but Stripe converts the money to US dollars and charges a conversion fee. Canadian GST/HST has its own settings (see the GST/HST help). Not handled yet: currency conversion and other currencies. The 1099 page is for US contractors only and leaves Canadian-dollar payments out.",
    keywords: ["currency", "canadian dollars", "cad", "usd", "us dollars", "canada", "cdn", "change currency", "default currency", "two currencies", "multi-currency", "exchange rate", "gst", "hst"],
  },
  {
    id: "gst-hst",
    category: "Finance",
    question: "How do I charge GST/HST and track it for my return? (Canadian sales tax)",
    answer:
      "Go to Settings, then Integrations, then GST/HST (shown when your main currency is Canadian dollars). Tick My business is registered for GST/HST and add your GST/HST number (like 123456789 RT0001), your province and how often you file. From then on, invoices, offer payment links and paid bookings add GST/HST at the rate for your customer's province: 13% HST in Ontario, 14% in Nova Scotia, 15% in New Brunswick, Newfoundland and Labrador and Prince Edward Island, and 5% GST everywhere else in Canada. Customers outside Canada are not charged. On an invoice the province comes from the contact's address, and you can change it. A payment link opens a short page where the buyer picks their province before paying, and a paid booking asks the same question. Payment links made before you turned GST/HST on do not charge it: press Remake on each offer. Every payment records the tax apart from your income, and you can add the GST/HST you paid on business expenses (or let Snap a receipt read it) so you can claim it back. Finance, then GST/HST shows each filing period: sales before tax, GST/HST you collected, GST/HST you paid that you can claim back, and the net tax to pay or get back, with the CRA line numbers, the due dates and a CSV for your accountant. You get a reminder before each return is due. Not registered yet? The Suite warns you as your sales get close to the $30,000 registration line. You or your accountant still file the return with the CRA. Sales in US dollars are left out of the report because the CRA needs Canadian dollars. For Quebec sales tax and BC, Saskatchewan or Manitoba sales tax, see the provincial sales tax help. This is a tool, not tax advice.",
    keywords: ["gst", "hst", "gst/hst", "sales tax", "canadian tax", "canada tax", "cra", "tax return", "input tax credit", "itc", "business number", "rt0001", "charge tax", "tax on invoice", "small supplier", "30,000", "register for gst"],
  },
  {
    id: "provincial-sales-tax",
    category: "Finance",
    question: "How do I charge Quebec sales tax (QST) or provincial sales tax (PST) in BC, Saskatchewan or Manitoba?",
    answer:
      "Go to Settings, then Integrations, then Canadian sales tax, and under Provincial sales tax tick each one your business is registered for: Quebec sales tax (QST, 9.975%), BC PST (7%), Saskatchewan PST (6%) or Manitoba RST (7%), with its registration number and how often you file. Each works on its own, with or without GST/HST. The tax is only added for customers in that province. QST is added on everything that has GST, so a Quebec customer pays GST 5% plus QST 9.975%. BC, Saskatchewan and Manitoba sales tax is added only where you tick Provincial sales tax applies: on an offer, a booking calendar or an invoice. Most coaching and consulting is not subject to it, while software, digital products and goods often are; the Suite never decides that for you, so ask your accountant which of your offers it applies to. Each tax shows as its own line on invoices, payment pages and bookings, and is recorded apart from GST/HST because it goes on a different return. A Quebec business can record the QST it paid on expenses and claim it back; PST paid on expenses is part of the cost. Finance, then Sales tax shows a section for each registration with the tax collected, anything to claim back, the amount to pay, the due dates and a download for your accountant, and you get a reminder before each return is due. Payment links made before you turned a tax on need Remake. You or your accountant still file with Revenu Québec or the province. The Suite does not warn you about provincial registration thresholds, which differ by province. This is a tool, not tax advice.",
    keywords: ["qst", "tvq", "quebec sales tax", "pst", "provincial sales tax", "bc pst", "saskatchewan pst", "manitoba rst", "retail sales tax", "revenu quebec", "provincial tax", "pst applies"],
  },
  {
    id: "help-any-app",
    category: "Account & Settings",
    question: "How do I get help with LC Volant?",
    answer:
      "Every LifeCharter app uses the same support team. In LC Volant press Get help at the top of the page. Or open Help, then Contact Support, and choose the app under Which app is this about. You get a confirmation email and our reply comes by email too.",
    keywords: ["help", "support", "volant help", "spark help", "fledge help", "contact support", "get help", "which app"],
  },
  {
    id: "gs-user-guide",
    category: "Getting Started",
    question: "Where is the User Guide, and how do I find a feature?",
    answer:
      "Open Getting Started in the left menu, then User Guide. Type what you want to do in your own words, or browse by menu area. The search box at the top of every page searches the guide too. Each entry says what the feature is, where to find it, how AI is part of it, how to use it day to day, how it helps your business health, tips, common questions and who sees it. The guide also opens while you finish your three assessments. Search runs inside the Suite and does not use your AI key.",
    keywords: ["user guide", "manual", "how to", "guide", "find a feature", "what does this do", "search", "instructions", "help"],
  },
  {
    id: "as-whats-new",
    category: "Account & Settings",
    question: "Where can I see what's new in the Suite?",
    answer:
      "Open Help, then Contact Support, and scroll to What's new. Every update is listed newest first. The whole list can be folded away, and each update opens and closes on its own (the newest starts open). Use Expand all or Collapse all. The page remembers whether you folded it on this device.",
    keywords: ["what's new", "whats new", "updates", "release notes", "new features", "changelog", "contact support"],
  },
];

// LifeCharter's own tools and closed features, kept out of what clients read and search.
const NOT_FOR_CLIENTS = ["gs-lc-fledge", "in-poststream", "cs-connect", "cs-schedule", "ai-content"];
export const CLIENT_KB = KNOWLEDGE_BASE.filter((e) => !NOT_FOR_CLIENTS.includes(e.id));

// Lightweight keyword-overlap retrieval: score each entry against the query and
// return the best matches. Good enough to ground the AI answer without a vector DB.
export function searchKb(query: string, limit = 5): KbEntry[] {
  const q = query.toLowerCase();
  const terms = q.split(/[^a-z0-9]+/).filter((t) => t.length > 2);
  const scored = CLIENT_KB.map((e) => {
    let score = 0;
    const hay = `${e.question} ${e.answer} ${e.keywords.join(" ")} ${e.category}`.toLowerCase();
    for (const kw of e.keywords) {
      if (q.includes(kw)) score += 3;
    }
    for (const t of terms) {
      if (hay.includes(t)) score += 1;
      if (e.question.toLowerCase().includes(t)) score += 1;
    }
    return { e, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.e);
}
