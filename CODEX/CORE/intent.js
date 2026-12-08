// CODEX Core Intent Detection System
// Classifies user requests into action categories:
// - explain: Explain something (no code changes)
// - research: Research a topic (web/docs lookup)
// - write: Write/create new content or code
// - modify: Modify existing code/files
// - execute: Execute commands or tools
// - multi_step: Complex multi-step task requiring planning

const INTENT_CATEGORIES = {
  EXPLAIN: 'explain',
  RESEARCH: 'research',
  WRITE: 'write',
  MODIFY: 'modify',
  EXECUTE: 'execute',
  MULTI_STEP: 'multi_step',
};

// Keywords that indicate each intent category
const INTENT_KEYWORDS = {
  [INTENT_CATEGORIES.EXPLAIN]: [
    'explain', 'read', 'what is', 'how does', 'describe', 'tell me about',
    'clarify', 'elaborate', 'breakdown', 'overview', 'summary',
  ],
  [INTENT_CATEGORIES.RESEARCH]: [
    'research', 'find', 'search', 'lookup', 'investigate', 'gather',
    'compile', 'survey', 'explore', 'discover',
  ],
  [INTENT_CATEGORIES.WRITE]: [
    'write', 'create', 'make', 'build', 'generate', 'produce',
    'draft', 'author', 'compose', 'implement', 'add',
  ],
  [INTENT_CATEGORIES.MODIFY]: [
    'modify', 'change', 'update', 'edit', 'refactor', 'fix',
    'patch', 'alter', 'adjust', 'correct', 'rewrite',
  ],
  [INTENT_CATEGORIES.EXECUTE]: [
    'run', 'execute', 'start', 'launch', 'perform', 'do',
    'test', 'build', 'deploy', 'install', 'uninstall',
  ],
  [INTENT_CATEGORIES.MULTI_STEP]: [
    'and then', 'after that', 'first', 'second', 'finally',
    'step by step', 'workflow', 'pipeline', 'automate',
    'orchestrate', 'coordinate', 'multiple',
  ],
};

// Patterns that strongly indicate multi-step or complex tasks
const COMPLEXITY_PATTERNS = [
  /deploy\s+to/i,
  /build\s+and\s+(test|deploy|release)/i,
  /fix\s+.*\s+and\s+(test|deploy)/i,
  /create\s+.*\s+and\s+(deploy|publish)/i,
  /research\s+.*\s+and\s+(write|implement|create)/i,
  /investigate\s+.*\s+and\s+(fix|resolve|implement)/i,
];

class IntentDetector {
  constructor(options = {}) {
    this.threshold = options.threshold || 0.3;
  }

  // Detect intent from user request text
  detect(request) {
    const lower = request.toLowerCase();
    const scores = {};

    // Score each intent category based on keyword matches
    for (const [category, keywords] of Object.entries(INTENT_KEYWORDS)) {
      let score = 0;
      for (const keyword of keywords) {
        if (lower.includes(keyword.toLowerCase())) {
          score += 1;
        }
      }
      // Normalize by keyword count
      scores[category] = keywords.length > 0 ? score / keywords.length : 0;
    }

    // Check for complexity patterns
    let complexityScore = 0;
    for (const pattern of COMPLEXITY_PATTERNS) {
      if (pattern.test(lower)) {
        complexityScore += 0.3;
      }
    }

    // Find the highest scoring category
    let bestCategory = INTENT_CATEGORIES.EXPLAIN;
    let bestScore = 0;

    for (const [category, score] of Object.entries(scores)) {
      if (score > bestScore) {
        bestScore = score;
        bestCategory = category;
      }
    }

    // Boost to multi-step if complexity patterns detected
    if (complexityScore > 0 && bestScore > 0) {
      const multiStepScore = scores[INTENT_CATEGORIES.MULTI_STEP] || 0;
      if (multiStepScore + complexityScore > bestScore) {
        bestCategory = INTENT_CATEGORIES.MULTI_STEP;
        bestScore = multiStepScore + complexityScore;
      }
    }

    // Determine confidence
    const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
    const confidence = totalScore > 0 ? bestScore / totalScore : 0;

    // Determine required capabilities based on intent
    const requiredCapabilities = this._getRequiredCapabilities(bestCategory);

    // Determine if planning is needed
    const needsPlanning =
      bestCategory === INTENT_CATEGORIES.MULTI_STEP ||
      bestCategory === INTENT_CATEGORIES.EXECUTE ||
      bestCategory === INTENT_CATEGORIES.MODIFY ||
      bestCategory === INTENT_CATEGORIES.WRITE;

    // Determine if Guardian review is needed
    const needsGuardian =
      bestCategory === INTENT_CATEGORIES.MODIFY ||
      bestCategory === INTENT_CATEGORIES.WRITE ||
      bestCategory === INTENT_CATEGORIES.EXECUTE;

    return {
      category: bestCategory,
      confidence: Math.min(confidence, 1.0),
      scores,
      complexityScore: Math.min(complexityScore, 1.0),
      needsPlanning,
      needsGuardian,
      requiredCapabilities,
      keywords: this._extractKeywords(lower),
    };
  }

  // Get required capabilities for an intent category
  _getRequiredCapabilities(category) {
    const capabilityMap = {
      [INTENT_CATEGORIES.EXPLAIN]: ['context_retrieval', 'response_generation'],
      [INTENT_CATEGORIES.RESEARCH]: ['web_research', 'search', 'synthesis'],
      [INTENT_CATEGORIES.WRITE]: ['file_write', 'code_generation'],
      [INTENT_CATEGORIES.MODIFY]: ['file_read', 'file_edit', 'code_analysis'],
      [INTENT_CATEGORIES.EXECUTE]: ['terminal_exec', 'tool_orchestration'],
      [INTENT_CATEGORIES.MULTI_STEP]: ['task_planning', 'tool_orchestration', 'agent_delegation'],
    };
    return capabilityMap[category] || ['context_retrieval', 'response_generation'];
  }

  // Extract relevant keywords from the request
  _extractKeywords(lower) {
    const commonWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to',
      'for', 'of', 'with', 'by', 'from', 'as', 'is', 'are', 'was',
      'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does',
      'did', 'will', 'would', 'could', 'should', 'may', 'might',
      'can', 'i', 'you', 'we', 'they', 'it', 'this', 'that',
      'these', 'those', 'my', 'your', 'our', 'their', 'its',
    ]);

    const words = lower
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !commonWords.has(w));

    return [...new Set(words)].slice(0, 20);
  }

  // Check if a request likely requires code modification
  requiresCodeModification(request) {
    const lower = request.toLowerCase();
    const modifyKeywords = [
      'fix', 'bug', 'error', 'issue', 'problem', 'refactor',
      'update', 'change', 'modify', 'edit', 'patch', 'correct',
      'rewrite', 'improve', 'optimize', 'upgrade', 'downgrade',
    ];
    return modifyKeywords.some(k => lower.includes(k));
  }

  // Check if a request likely requires file creation
  requiresFileCreation(request) {
    const lower = request.toLowerCase();
    const createKeywords = [
      'create', 'new', 'add', 'generate', 'write', 'make',
      'build', 'implement', 'scaffold', 'init',
    ];
    return createKeywords.some(k => lower.includes(k));
  }
}

module.exports = { IntentDetector, INTENT_CATEGORIES };
