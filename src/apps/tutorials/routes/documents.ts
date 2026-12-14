import { NextResponse } from 'next/server'
import { readJsonBody } from 'server/authorize'
import { defineFeature, type FeatureContext } from 'server/feature'
import { deleteDocument, getDocument, prepareDocumentEdit, type SourceSubmission } from 'server/rag'

import { EDITOR_ACCESS, TUTORIALS_APP } from '../server'
import { ingestErrorResponse, ingestNow, requestApproval, submitterOf } from './submit'

type DocumentContext = FeatureContext<RouteContext<'/api/tutorials/documents/[slug]'>>

const feature = { owner: TUTORIALS_APP, feature: 'documents', access: EDITOR_ACCESS } as const

const notFound = () => NextResponse.json({ error: 'Nie znaleziono dokumentu.' }, { status: 404 })

export const documentGet = defineFeature(feature, async ({ ctx }: DocumentContext) => {
  const document = await getDocument(TUTORIALS_APP, (await ctx.params).slug)
  return document ? NextResponse.json({ document }) : notFound()
})

export const documentPatch = defineFeature(
  feature,
  async ({ request, ctx, session, trace }: DocumentContext) => {
    const { user } = session

    const body = await readJsonBody(request)
    if (body instanceof NextResponse) return body

    let edit: SourceSubmission
    try {
      const { slug } = await ctx.params
      edit = await trace.step('prepare', async () =>
        prepareDocumentEdit(TUTORIALS_APP, slug, body, await submitterOf(user.id)),
      )
    } catch (err) {
      return ingestErrorResponse(err)
    }

    if (user.isRoot) return ingestNow(trace, edit, `Zapisano „${edit.title}”.`)
    return requestApproval(
      trace,
      { type: 'rag.source_submitted', data: edit },
      `Zmiana „${edit.title}” czeka na akceptację administratora.`,
    )
  },
)

export const documentDelete = defineFeature(
  feature,
  async ({ ctx, session, trace }: DocumentContext) => {
    const { user } = session

    const document = await trace.step('load', async () =>
      getDocument(TUTORIALS_APP, (await ctx.params).slug),
    )
    if (!document) return notFound()
    const { slug, title, category, sourceUrl, chunks } = document

    if (user.isRoot) {
      await trace.step('delete', () => deleteDocument(TUTORIALS_APP, slug))
      return NextResponse.json({ message: `Usunięto „${title}” z bazy wiedzy.` })
    }
    return requestApproval(
      trace,
      {
        type: 'rag.document_delete_requested',
        data: {
          app: TUTORIALS_APP,
          slug,
          title,
          category,
          sourceUrl,
          chunks,
          submittedBy: await submitterOf(user.id),
        },
      },
      `Prośba o usunięcie „${title}” czeka na akceptację administratora.`,
    )
  },
)
