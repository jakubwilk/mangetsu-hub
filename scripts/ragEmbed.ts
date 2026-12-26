import './loadEnv'

import { db } from '../src/server/db'
import { embedMissingChunks } from '../src/server/rag/ingest'

// Fills in vectors for chunks without one, e.g. after a change of the embedding model.
// Every chunk is saved on its own, so an interrupted run continues where it stopped.
const main = async () => {
  const count = await embedMissingChunks((done, total) => {
    if (done % 10 === 0 || done === total) console.log(`  ${done}/${total}`)
  })
  console.log(count ? `\nPrzeliczono ${count} chunków.` : 'Wszystkie chunki mają już embeddingi.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
