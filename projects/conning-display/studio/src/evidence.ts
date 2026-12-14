// 研究目录 eye_tracking_project 下的正式任务基线（Task / C0），每个情景 33 人。
// 08_gate3_formal_statistics/v01_frozen/tables/table_02_descriptive_statistics.csv
// 取 fp3000 与 ttff_rmst3000 的 mean，分别保留一位百分数、取整至毫秒。
// 07_gate2_formal_metrics/v01_frozen/gate2_metric_contract.md 定义了 3 秒首次注视窗口。
// 下列观测值独立于当前模拟配置，未在 3 秒内注视的记录也计入受限平均等待。
export const evidence = {
  // 第 336–337、344–345 行。靠泊 Speed 联合区口径见
  // 10_gate4_attention_requirement_model/gate4b_arm_construction/v01_frozen/arm_scenario_synthesis.md 第 35 行。
  docking: [
    { title: 'ROT 3 秒取得率', rate: '21.2', detail: '7 人 · 受限等待 2,689 ms' },
    { title: 'Speed 联合区取得率', rate: '97.0', detail: '32 人 · 受限等待 952 ms' },
  ],
  // 第 556–557、560–561 行。
  navigation: [
    { title: 'Route 3 秒取得率', rate: '51.5', detail: '17 人 · 受限等待 2,508 ms' },
    { title: 'Speed 3 秒取得率', rate: '84.8', detail: '28 人 · 受限等待 1,192 ms' },
  ],
  // 第 444–445、452–453 行。
  harbor: [
    { title: 'ROT 3 秒取得率', rate: '78.8', detail: '26 人 · 受限等待 1,819 ms' },
    { title: 'Speed 3 秒取得率', rate: '93.9', detail: '31 人 · 受限等待 1,870 ms' },
  ],
}

export const evidenceSource = {
  docking: '靠泊基线眼动实验共 33 人，前 3 秒内注视船速区或局部运动区均计入联合区。',
  navigation: '航行基线眼动实验共 33 人，分别统计前 3 秒内注视航线区和船速区的人数占比。',
  harbor: '港内航行基线眼动实验共 33 人，分别统计前 3 秒内注视转向率区和船速区的人数占比。',
}

// 第二次实验，面板提示相对固定底图。来源为 analysis_stage2_20261122
// behavior/contrasts.csv 第 59、2、80 行及 eye/eye_contrasts.csv 第 34 行。
export const contrasts = {
  click: '航行与进港合并，正确首击耗时缩短 26.4%（35 人）。',
  relation: '三情景合并，关系判断正确率提高 15.7 个百分点（35 人）。',
  sequence: '靠泊时，4 秒内看全 LONG 和 BOW 的比例降低 20.6 个百分点（34 人）。',
  depth: '三情景合并，水深变化后 1.5 秒内的命中率降低 12.9 个百分点（35 人）。',
}
