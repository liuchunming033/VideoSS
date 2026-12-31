export const wakeCycleTimelineDemo = {
 id:'wake-cycle-timeline',
 name:'Run / Asleep 唤醒时间轴',
 group:'概念与结构',
 desc:'把 Run 与 Asleep 段交替排成一条按持续时间缩放的时间轴；休眠段标出 0 token，事件触发的唤醒在对应位置出现标记，并汇总运行/休眠总时长与唤醒次数。',
 duration:12,
 title:'Always-on Agent：不常驻推理，等事件再醒来',
 subtitle:'虚线块为休眠，实心块为一次 run；唤醒由事件触发',
 source:'原创示例 · 时间与 token 为模拟值，非真实账单或运行日志',
 unit:'s', runLabel:'Run', asleepLabel:'Asleep', zeroLabel:'0 token', wakeLabel:'事件唤醒',
 items:[
  {state:'run', value:3, title:'收到新消息', text:'处理用户请求'},
  {state:'asleep', value:20, title:'等待下一个事件', text:'不调用模型'},
  {state:'run', value:4, title:'定时器到点', text:'收件箱唤醒 run'},
  {state:'asleep', value:35, title:'等待下一个事件', text:'不调用模型'},
  {state:'run', value:5, title:'Webhook 到达', text:'写回状态后休眠'}
 ]
};
