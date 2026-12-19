priority: 2

// ─────────────────────────────────────────────────────────────────────────────
// 物理模拟（simulated）两条序列加工配方在亡者世界里被 KubeJS 连带删掉了，这里补回来。
//
// 原因：startup_scripts/removals.js 的 global.removal 里有 'create:iron_sheet'，
// removal/items.js 会对它执行 event.remove({ output: 'create:iron_sheet' })。
// 而 Create 的序列加工 JSON 用 results 数组描述产出，铁板是作为「失败副产物」写进去的，
// KubeJS 的 kubejs-create 又把 results 注册成 OUTPUT_ARRAY，于是 hasOutput('create:iron_sheet')
// 命中了整条序列加工配方：
//     simulated:sequenced_assembly/engine_assembly        （results 里 create:iron_sheet 16%）
//     simulated:sequenced_assembly/gyroscopic_mechanism   （results 里 create:iron_sheet  8%）
// 两条一起消失，JEI 里完全看不到。
//
// 这里在删除之后重新注册（priority 2 > removal 的 priority 1），并把那个铁板副产物换成
// 沉浸工程的铁板 —— 既符合本整合包「板材统一用 IE」的设定，也不会再被同一个过滤器命中。
// 用新的 recipe id（kubejs:...），同时把原 id 显式移除，保证无论脚本执行顺序如何都只留一份。
// ─────────────────────────────────────────────────────────────────────────────

ServerEvents.recipes(event => {
	const IRON_PLATE = 'immersiveengineering:plate_iron'

	event.remove({ id: 'simulated:sequenced_assembly/engine_assembly' })
	event.remove({ id: 'simulated:sequenced_assembly/gyroscopic_mechanism' })

	// ── 引擎组件（原 loops 8，铁板副产物 16% → IE 铁板）────────────────────
	let engineIncomplete = 'simulated:incomplete_engine_assembly'
	event.recipes.create.sequenced_assembly([
		Item.of('simulated:engine_assembly').withChance(50.0),
		Item.of(IRON_PLATE).withChance(16.0),
		Item.of('minecraft:iron_nugget').withChance(15.0),
		Item.of('create:industrial_iron_block').withChance(10.0),
		Item.of('minecraft:iron_bars').withChance(8.0),
		Item.of('minecraft:iron_helmet')
	], '#forge:plates/iron', [
		event.recipes.createCutting(engineIncomplete, engineIncomplete),
		event.recipes.createPressing(engineIncomplete, engineIncomplete)
	]).transitionalItem(engineIncomplete)
		.loops(8)
		.id('kubejs:simulated/engine_assembly')

	// ── 陀螺仪构件（原 loops 5，铁板副产物 8% → IE 铁板）────────────────────
	let gyroIncomplete = 'simulated:incomplete_gyroscopic_mechanism'
	event.recipes.create.sequenced_assembly([
		Item.of('simulated:gyroscopic_mechanism').withChance(200.0),
		Item.of(IRON_PLATE).withChance(8.0),
		Item.of('create:andesite_alloy').withChance(8.0),
		Item.of('create:brass_nugget').withChance(3.0),
		Item.of('create:crushed_raw_iron').withChance(2.0),
		Item.of('minecraft:compass')
	], '#forge:plates/iron', [
		event.recipes.createDeploying(gyroIncomplete, [gyroIncomplete, 'create:cogwheel']),
		event.recipes.createDeploying(gyroIncomplete, [gyroIncomplete, 'create:shaft']),
		event.recipes.createDeploying(gyroIncomplete, [gyroIncomplete, '#forge:nuggets/brass'])
	]).transitionalItem(gyroIncomplete)
		.loops(5)
		.id('kubejs:simulated/gyroscopic_mechanism')
})
