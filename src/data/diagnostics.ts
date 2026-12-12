import { repository } from './atlas';
import type { Lang } from './content';

// Historical totals, preserved as reported. The archived row-level data is partial.
// https://github.com/mogwai911/agent-failure-diagnosis-case-study/blob/main/docs/diagnostic-data.md
export const reports = [
  { label:{zh:'开发集',en:'Development'}, n:25, strict:22, relaxed:23 },
  { label:{zh:'测试集',en:'Test'}, n:20, strict:14, relaxed:15 },
];

export const steps = (lang:Lang) => lang==='zh' ? [
  {
    name:'Agent 执行', title:'原案例的自检脚本连上了 A。',
    system:'Agent 启动监控服务，写了一个小脚本。它通过自己创建的套接字发送控制指令，收到了成功响应。',
    decision:'我先记下它实际测试的路径，再回到任务描述里找验收条件。自检只能证明这条路径可用。',
  },
  {
    name:'验收结果', title:'外部验证器却连不上服务。',
    system:'验证器独立执行测试。它从任务约定的入口发起连接，返回失败。',
    decision:'我把两次检查放在一起看。既然一次成功、一次失败，就要先弄清两者的条件差在哪。',
  },
  {
    name:'失败抽样', title:'两次检查，究竟测了什么？',
    system:'启动输出正常，记录中也没有运行器或网络异常。自检脚本和验收反馈都留下了连接路径。',
    decision:'我选这条记录做复核，因为它同时保留了成功和失败的证据。至于同类问题有多常见，还要看其他样本。',
  },
  {
    name:'人工复核', title:'服务在 A，验收找的是 B。',
    system:'服务和自检脚本都用了路径 A，任务与验证器约定的却是路径 B。',
    decision:'我以任务要求为准。验证器用对了路径，Agent 把自己的实现当成了验收标准。',
  },
  {
    name:'失败诊断', title:'问题出在对接口约定的理解。',
    system:'系统把运行结果、路径差异和候选原因整理在一起，供人工复查。',
    decision:'我把结果记作验收失败，把主因标为误解接口约定。这样就能与服务根本没启动的情况分开统计。',
    code:'verifier_fail.misunderstanding',
  },
  {
    name:'优化决策', title:'让自检和验收检查同一个入口。',
    system:'按任务约定在 B 创建服务入口。再让一个独立脚本读取约定路径，确认入口存在且可连接。',
    decision:'我会先加这项检查，再重跑同类任务。服务放错位置时，自检应当报错。位置正确时，两边才会同时通过。',
  },
] : [
  {
    name:'Agent run', title:'In the original run, the self-check passes at A.',
    system:'The agent configures a monitoring service and writes a helper script. The script connects to the socket the agent created.',
    decision:'I record which path the script tested and look up the acceptance criteria. So far, we know that one path works.',
  },
  {
    name:'Verification', title:'The external verifier cannot connect.',
    system:'The verifier runs an independent test. It connects at the endpoint specified in the task and gets a failure.',
    decision:'I put the two checks side by side. With one pass and one failure, I want to know which conditions changed.',
  },
  {
    name:'Sampling', title:'What did each check actually test?',
    system:'Startup looks normal and the run reports no runner or network exception. The helper and verifier both leave evidence of the path they used.',
    decision:'I select this run because it contains evidence of both outcomes. I need other runs to know how often this happens.',
  },
  {
    name:'Human review', title:'The service is at A. The verifier looks at B.',
    system:'The service and helper both use path A. The task and the verifier agree on path B.',
    decision:'I check the task wording. The verifier followed it. The agent used its own implementation as the acceptance criterion.',
  },
  {
    name:'Diagnosis', title:'The agent misunderstood the interface.',
    system:'The system collects the outcome, the conflicting paths and a proposed cause for review.',
    decision:'I record a verifier failure and label the cause as a misunderstood contract. This keeps it separate from a service that never started.',
    code:'verifier_fail.misunderstanding',
  },
  {
    name:'Next action', title:'Test the endpoint the task specifies.',
    system:'Expose the service at B. Have an independent test read the path from the task and check that the endpoint exists and is reachable.',
    decision:'I would rerun similar tasks. A misplaced service should fail the self-check. Both checks should pass at the correct path.',
  },
];

export const actions = (lang:Lang) => lang==='zh' ? [
  ['输出契约不匹配','服务能运行，路径却与约定不符。文件名和输出格式也可能出同样的问题。','把路径、名称和格式写进独立测试。交付前从使用方的入口验证一次。'],
  ['环境故障','依赖缺失、权限不足或服务限流，都可能让正确的实现跑不起来。','先单独检查环境，在条件恢复后重跑同一任务，确认故障是否随之消失。'],
  ['调试循环偏移','同一组约束反复失败。局部指标在改善，整体方案却可能始终不可行。','预先设定停止条件。多次调参仍过不了同一项检查时，重新分析约束，换一种算法。'],
  ['任务理解错误','题目要求保留 30 × 10 的矩阵，Agent 却交付了 10 × 10 的基。','先列出允许的变换和必须保留的维度。生成结果后，逐项核对矩阵形状和行数。'],
] : [
  ['Contract mismatch','The service works at the wrong path. Files can also have the wrong name or format.','Test names, paths and formats independently. Check the output as its consumer would.'],
  ['Environment failure','A missing dependency, denied permission or rate limit can stop a working implementation.','Check the environment in isolation. Restore the missing condition and retry the same task.'],
  ['Debug loop drift','The same constraints keep failing. Individual metrics improve, but the strategy may never converge.','Set a stopping rule. If tuning keeps missing the same constraint, reconsider feasibility and try a different algorithm.'],
  ['Task meaning error','The task requires a 30 × 10 matrix. The agent returns a 10 × 10 basis instead.','List permitted transformations and required dimensions first. Check the shape and row count of the result.'],
];

export const traceSource=repository+'/blob/main/sanitized_examples/example_agent_trace.md';
export function references(lang:Lang) {
  const zh=lang==='zh';
  const file=repository+'/blob/main/';
  return [
    {label:zh?'项目介绍':'Project overview', url:zh?file+'README.zh-CN.md':repository+'#readme', type:zh?'中文':'README'},
    {label:zh?'项目复盘':'Case study', url:file+'docs/case_study.md', type:zh?'中文':'Chinese'},
    {label:zh?'脱敏失败案例':'Failure cases', url:file+'docs/failure_cases.md', type:zh?'英文':'Cases'},
    {label:zh?'脱敏执行轨迹':'Sanitized run', url:traceSource, type:zh?'英文':'Trace'},
    {label:zh?'评测方法':'Evaluation method', url:file+'docs/evaluation.md', type:zh?'英文':'Notes'},
    {label:zh?'结果快照':'Result snapshots', url:file+'assets/result_table.md', type:zh?'英文':'Data'},
    {label:zh?'可复算范围与数据限制':'Data and reproducibility', url:file+'docs/diagnostic-data.md', type:zh?'英文':'Data'},
    {label:zh?'研究报告':'Research report', url:'https://mogwai911.github.io/agent-failure-diagnosis-case-study/research/report.pdf',type:'PDF'},
    {label:zh?'项目仓库':'Project repository', url:repository,type:'GitHub'},
  ];
}
