/**
 * Which side the app's head finder (`server/heads/`) says each head faces, against labels by eye.
 *
 *   deno run -A sides.ts <comfy address, or mflux> <session folder> <labels.json> <out.json> [how many]
 *
 * `labels.json` is a list of `{ "file": a render in the folder, "who": a Subject with a sheet,
 * "side": "left" or "right" }`, only heads clearly turned to a side. Labels of a real Session stay
 * out of the repo. With how many, that many heads spread over the list.
 */
import { comfyuiAskPicture } from '../../../../server/heads/comfyui.ts'
import { type Head, headFinder } from '../../../../server/heads/heads.ts'
import { mfluxAskPicture } from '../../../../server/heads/mflux.ts'

const [where, folder, labelsAt, out, count] = Deno.args
const finder = headFinder(
  where === 'mflux' ? mfluxAskPicture() : comfyuiAskPicture({ address: where }),
)
const session = JSON.parse(await Deno.readTextFile(`${folder}/session.json`))
const all: { file: string; who: string; side: string }[] = JSON.parse(
  await Deno.readTextFile(labelsAt),
)
const step = count ? all.length / Number(count) : 1
const labels = all.filter((_, i) => !count || Math.floor(i / step) !== Math.floor((i - 1) / step))
const rows: { file: string; who: string; side: string; head?: Head }[] = []
const tally = { right: 0, wrong: 0, front: 0, missed: 0 }
for (const label of labels) {
  const { identity } = session.sheets.find((s: { subject: string }) => s.subject === label.who)
  const [head] = await finder.find(
    { dir: folder, image: label.file, who: { name: label.who, identity } },
    AbortSignal.timeout(300_000),
  )
  rows.push({ ...label, head })
  const said = head?.facing
  tally[!said ? 'missed' : said === 'front' ? 'front' : said.endsWith(label.side) ? 'right' : 'wrong']++
  if (!said?.endsWith(label.side)) console.log(label.file, label.who, label.side, 'said', said)
  await Deno.writeTextFile(out, JSON.stringify(rows, null, 1))
}
console.log(labels.length, 'heads', JSON.stringify(tally))
