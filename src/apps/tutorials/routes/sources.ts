import { NextResponse } from 'next/server'
import { readJsonBody } from 'server/authorize'
import { defineFeature } from 'server/feature'
import { prepareSourceSubmission, type SourceSubmission } from 'server/rag'

import { EDITOR_ACCESS, TUTORIALS_APP } from '../server'
import { ingestErrorResponse, ingestNow, requestApproval, submitterOf } from './submit'

export const sourcesPost = defineFeature(
  { owner: TUTORIALS_APP, feature: 'sources', access: EDITOR_ACCESS },
  async ({ request, session, trace }) => {
    const { user } = session

    const body = await readJsonBody(request)
    if (body instanceof NextResponse) return body

    let submission: SourceSubmission
    try {
      submission = await trace.step('prepare', async () =>
        prepareSourceSubmission(TUTORIALS_APP, body, await submitterOf(user.id)),
      )
    } catch (err) {
      return ingestErrorResponse(err)
    }

    const isUpdate = submission.mode === 'update'
    if (user.isRoot) {
      const action = isUpdate ? 'Zaktualizowano' : 'Dodano'
      return ingestNow(trace, submission, `${action} „${submission.title}” w bazie wiedzy.`)
    }

    const action = isUpdate ? 'Aktualizacja' : 'Nowy dokument'
    return requestApproval(
      trace,
      { type: 'rag.source_submitted', data: submission },
      `${action} „${submission.title}” czeka na akceptację administratora.`,
    )
  },
)
