
# DataCheck — Development Roadmap

## Future Feature: AI Analyst

**Status:** Planned — Deferred until relevant AI course topics are completed.

The AI Analyst will extend DataCheck beyond traditional statistical analysis by allowing users to understand, question, and improve their datasets using AI.

### 1. AI-Generated Dataset Insights
- Automatically summarize important dataset findings.
- Explain patterns, trends, and unusual values.
- Highlight potential data-quality problems.
- Generate understandable insights from analysis results.

### 2. Ask Your Data
- Allow users to ask questions about their datasets in natural language.
- Answer questions using actual dataset information.
- Support questions about statistics, distributions, missing values, and relationships.
- Avoid generating answers unsupported by the available data.

### 3. Intelligent Cleaning Recommendations
- Identify potential cleaning operations.
- Recommend suitable missing-value strategies.
- Suggest duplicate removal and whitespace cleanup.
- Explain why each recommendation may be useful.
- Let users review recommendations before applying them.

### 4. AI Explanations
- Explain statistical findings in simple language.
- Explain outliers, correlations, and distributions.
- Help users understand what their analysis results mean.

## Planned Technical Approach

- Integrate AI through the FastAPI backend.
- Keep provider API keys on the server.
- Use a provider-independent AI service structure.
- Send structured analysis results and relevant data samples rather than entire datasets by default.
- Validate AI outputs before displaying or applying recommendations.
- Add appropriate request limits and usage tracking.
- Keep AI features optional and protect existing analysis functionality.

## Implementation Prerequisites

Before implementation:

- [ ] Complete relevant AI topics in the Bootcamp course.
- [ ] Understand LLM APIs and prompting.
- [ ] Understand structured outputs and response validation.
- [ ] Understand embeddings and retrieval if needed.
- [ ] Review privacy, security, and AI usage costs.
- [ ] Choose an appropriate AI provider.

## Current State

- [x] AI Analyst Coming Soon card added to the Analysis page.
- [ ] AI backend integration.
- [ ] AI-generated dataset insights.
- [ ] Ask Your Data.
- [ ] Intelligent cleaning recommendations.
- [ ] AI explanations.
- [ ] AI usage limits and monitoring.

**Important:** Do not implement the actual AI integration until the relevant course material has been covered and reviewed.
