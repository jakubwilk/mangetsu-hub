import { CharacterPage } from 'apps/characters-planner/page'

import { HubHeader } from '../../_components/HubHeader'

const Page = async ({ params }: PageProps<'/characters-planner/[id]'>) => {
  const { id } = await params

  return <CharacterPage header={<HubHeader appId="characters-planner" />} characterId={id} />
}

export default Page
