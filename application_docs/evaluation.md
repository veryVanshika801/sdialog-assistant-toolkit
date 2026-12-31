# Evaluation

Stored conversations can be evaluated from `/evaluation`:

- **Live Mode (`sdialog`)**: Delegates to `sdialog.evaluation.ToolSequenceValidator` and `sdialog.evaluation.LLMJudgeYesNo`.
- **Demo Mode (`demo`)**: Runs deterministic lexical stats, speaker turn balance, politeness cue ratio, and tool sequence presence checks, labelled `source_mode: "demo"`.
