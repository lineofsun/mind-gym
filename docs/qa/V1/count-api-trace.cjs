/** T05 메모: API route trace(.nft.json)에 web/content/exercises/*.json이 포함되는지 센다. 실행: node docs/qa/V1/count-api-trace.cjs */
const path = require("node:path");
const file = path.join(__dirname, "../../../web/.next/server/app/api/[...segments]/route.js.nft.json");
const files = require(file).files;
const exercises = files.filter((p) => /content[\/]exercises[\/][^\/]+\.json$/.test(p));
const env = files.filter((p) => /\.env/.test(p));
console.log(JSON.stringify({ nft: path.relative(path.join(__dirname, "../../.."), file), total: files.length, exerciseJson: exercises.length, envFiles: env.length, sample: exercises.slice(0, 2) }, null, 2));
process.exitCode = exercises.length >= 47 && env.length === 0 ? 0 : 1;
