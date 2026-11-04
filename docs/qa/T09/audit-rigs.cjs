/* Reproducible offline geometry audit; no app engine/test ownership changes. */
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../../..');
const webRequire = createRequire(path.join(root, 'web/package.json'));
const ts = webRequire('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const { EquipmentRig } = require(path.join(root, 'web/components/sim/equipment-rig.ts'));
const { solveTwoBone } = require(path.join(root, 'web/components/sim/rig-math.ts'));
const { SIM_EXERCISES } = require(path.join(root, 'web/components/sim/catalog.ts'));
const results = [];
for (const exercise of SIM_EXERCISES) {
  const specPath = path.join(root, 'web/content/sim', exercise.id + '.json');
  const spec = fs.existsSync(specPath) ? JSON.parse(fs.readFileSync(specPath, 'utf8')) : {
    id: exercise.id, rig: { movingParts: [] }, avatar: { anchors: { pelvis: 'SeatAnchor', leftHand: 'Handle_L', rightHand: 'Handle_R', leftFoot: 'Plate_L', rightFoot: 'Plate_R' } },
    muscleHighlight: { primary: ['quadriceps'], secondary: ['hamstrings'] }, mistakes: [{ id: 'knee_valgus', poseDelta: { kneeIn: .6 } }],
  };
  const rig = new EquipmentRig(spec);
  let maxError = 0, finite = true, maxMeshes = 0;
  for (let i = 0; i <= 100; i++) {
    rig.update(i / 100, i % 2 ? spec.mistakes[0]?.id : null, true, 40, i / 100);
    maxError = Math.max(maxError, rig.maxIkError);
    rig.group.traverse(o => { if (![...o.position, ...o.quaternion, ...o.scale].every(Number.isFinite)) finite = false; });
    maxMeshes = Math.max(maxMeshes, rig.inspect().meshes);
  }
  const missingNodes = spec.rig.movingParts.filter(p => !rig.group.getObjectByName(p.node)).map(p => p.node);
  const missingAnchors = Object.values(spec.avatar.anchors).filter(n => !rig.group.getObjectByName(n));
  results.push({ id: exercise.id, specSource: fs.existsSync(specPath) ? 'T09L JSON' : 'audit fixture', finite, maxIkErrorM: maxError, meshesWithGhost: maxMeshes, missingNodes, missingAnchors, bones: rig.inspect().boneNames.length });
  rig.dispose();
}
const edgeCases = [[0, 0, 0], [0, 2, 0], [0, 0.4, 0]].map(target => solveTwoBone([0, 0, 0], target, [0, 1, 0], .4, .4));
const pass = results.every(r => r.finite && r.maxIkErrorM < .005 && !r.missingNodes.length && !r.missingAnchors.length) && edgeCases.every(r => [...r.joint, ...r.end].every(Number.isFinite));
const report = { date: new Date().toISOString(), pass, sampleCount: 101, note: '코드 생성 플레이스홀더의 도달성/유한값/명명 규약 검증이며 실제 인체 생체역학 검증은 아님.', results, ikDegenerateCasesFinite: edgeCases.every(r => [...r.joint, ...r.end].every(Number.isFinite)) };
fs.writeFileSync(path.join(__dirname, 'rig-audit.json'), JSON.stringify(report, null, 2));
console.table(results.map(r => ({ id: r.id, maxErrorMm: +(r.maxIkErrorM * 1000).toFixed(2), finite: r.finite, meshes: r.meshesWithGhost })));
console.log('RIG AUDIT', pass ? 'PASS' : 'FAIL');
process.exitCode = pass ? 0 : 1;
