export const PROMPT_CATEGORIES = [
  {
    id: 'productivity',
    name: 'Productivity',
    icon: 'Zap',
    prompts: [
      { title: 'Daily planner', prompt: 'Create a focused daily plan for: [your goal]. Include time blocks, priorities, and breaks.' },
      { title: 'Meeting summary', prompt: 'Summarize these meeting notes into action items, decisions, and owners: [paste notes]' },
      { title: 'Email triage', prompt: 'Help me prioritize and draft replies for these emails: [paste emails]' },
      { title: 'Weekly review', prompt: 'Help me run a weekly review. Ask me about wins, blockers, and priorities for next week.' },
    ],
  },
  {
    id: 'writing',
    name: 'Writing',
    icon: 'PenLine',
    prompts: [
      { title: 'Blog outline', prompt: 'Create a detailed blog post outline about [topic] for an audience of [audience].' },
      { title: 'Rewrite for clarity', prompt: 'Rewrite this text to be clearer and more concise while keeping the meaning: [paste text]' },
      { title: 'Story opening', prompt: 'Write 3 different opening paragraphs for a story about [premise].' },
      { title: 'Ad copy', prompt: 'Write 5 short ad variations for [product] targeting [audience].' },
    ],
  },
  {
    id: 'coding',
    name: 'Coding',
    icon: 'Code2',
    prompts: [
      { title: 'Explain code', prompt: 'Explain what this code does, step by step, in plain language: [paste code]' },
      { title: 'Debug helper', prompt: 'Here is my error and code. Help me find the bug: [paste error + code]' },
      { title: 'Code review', prompt: 'Review this code for bugs, security issues, and improvements: [paste code]' },
      { title: 'Write tests', prompt: 'Write unit tests for this function: [paste function]' },
    ],
  },
  {
    id: 'learning',
    name: 'Learning',
    icon: 'GraduationCap',
    prompts: [
      { title: 'Explain simply', prompt: 'Explain [concept] like I am a smart beginner. Use an analogy.' },
      { title: 'Quiz me', prompt: 'Quiz me on [topic] with 5 questions, then grade my answers.' },
      { title: 'Study plan', prompt: 'Create a 2-week study plan to learn [skill] from scratch.' },
      { title: 'Compare concepts', prompt: 'Compare [A] vs [B]: differences, use cases, and when to choose each.' },
    ],
  },
  {
    id: 'business',
    name: 'Business',
    icon: 'Briefcase',
    prompts: [
      { title: 'Pitch deck outline', prompt: 'Outline a pitch deck for [startup idea], slide by slide.' },
      { title: 'SWOT analysis', prompt: 'Run a SWOT analysis for [business/idea].' },
      { title: 'Pricing strategy', prompt: 'Suggest a pricing strategy for [product/service] targeting [market].' },
      { title: 'Cold outreach', prompt: 'Write a short, non-spammy cold outreach email to [prospect type] about [offer].' },
    ],
  },
  {
    id: 'creative',
    name: 'Creative',
    icon: 'Palette',
    prompts: [
      { title: 'Brainstorm names', prompt: 'Brainstorm 20 name ideas for [project] — mix of descriptive, abstract, and playful.' },
      { title: 'Poem', prompt: 'Write a poem about [theme] in the style of [style/poet].' },
      { title: 'Worldbuilding', prompt: 'Help me build a fantasy world: geography, factions, magic system, and one conflict.' },
      { title: 'Tagline', prompt: 'Write 10 taglines for [brand/product] that are short, memorable, and benefit-driven.' },
    ],
  },
];
