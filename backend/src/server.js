import cors from 'cors'
import express from 'express'
import { FieldValue } from 'firebase-admin/firestore'
import { adminAuth, adminDb } from './firebase-admin.js'

const app = express()
const port = Number(process.env.PORT || 10000)
const allowedOrigins = (process.env.API_ALLOWED_ORIGINS || '').split(',').map((value) => value.trim()).filter(Boolean)

app.disable('x-powered-by')
app.use(express.json({ limit: '16kb' }))
app.use(cors({ origin(origin, callback) {
  if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
  return callback(new Error('Origin is not allowed.'))
}, methods: ['GET', 'POST'], allowedHeaders: ['Authorization', 'Content-Type'] }))

app.get('/health', (_request, response) => response.json({ ok: true, service: 'office-kpi-tracker-api' }))

async function authenticatedUser(request) {
  const token = request.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) throw new ApiError(401, 'A Firebase ID token is required.')
  return adminAuth.verifyIdToken(token)
}

async function activeMembership(organizationId, uid) {
  const snapshot = await adminDb.doc(`organizations/${organizationId}/members/${uid}`).get()
  const membership = snapshot.data()
  if (!snapshot.exists || !membership?.active) throw new ApiError(403, 'You are not an active organization member.')
  return membership
}

function surveyInput(body) {
  const fields = ['jobSatisfaction', 'workLifeBalance', 'environmentSatisfaction', 'intentToStay']
  const result = {}
  for (const field of fields) {
    const value = body?.[field]
    if (!Number.isInteger(value) || value < 1 || value > 5) throw new ApiError(400, `${field} must be an integer between 1 and 5.`)
    result[field] = value
  }
  if (typeof body?.workloadManageable !== 'boolean') throw new ApiError(400, 'workloadManageable must be true or false.')
  return { ...result, workloadManageable: body.workloadManageable }
}

app.post('/api/organizations/:organizationId/survey-responses', async (request, response, next) => {
  try {
    const user = await authenticatedUser(request)
    const { organizationId } = request.params
    const membership = await activeMembership(organizationId, user.uid)
    if (!['employee', 'manager', 'hr_admin', 'org_admin'].includes(membership.role)) throw new ApiError(403, 'Your role cannot submit survey responses.')
    const answer = surveyInput(request.body)
    const organization = adminDb.doc(`organizations/${organizationId}`)
    const receipt = organization.collection('surveySubmissionReceipts').doc(user.uid)
    const summary = organization.collection('surveySummaries').doc('current')
    await adminDb.runTransaction(async (transaction) => {
      if ((await transaction.get(receipt)).exists) throw new ApiError(409, 'You have already submitted this survey.')
      const summaryData = (await transaction.get(summary)).data() || {}
      transaction.set(receipt, { submittedAt: FieldValue.serverTimestamp() })
      transaction.set(summary, {
        responseCount: Number(summaryData.responseCount || 0) + 1,
        jobSatisfactionTotal: Number(summaryData.jobSatisfactionTotal || 0) + answer.jobSatisfaction,
        workLifeBalanceTotal: Number(summaryData.workLifeBalanceTotal || 0) + answer.workLifeBalance,
        environmentSatisfactionTotal: Number(summaryData.environmentSatisfactionTotal || 0) + answer.environmentSatisfaction,
        intentToStayTotal: Number(summaryData.intentToStayTotal || 0) + answer.intentToStay,
        manageableWorkloadCount: Number(summaryData.manageableWorkloadCount || 0) + (answer.workloadManageable ? 1 : 0),
        updatedAt: FieldValue.serverTimestamp(), schemaVersion: 1,
      })
    })
    response.status(201).json({ ok: true })
  } catch (error) { next(error) }
})

app.get('/api/organizations/:organizationId/survey-summary', async (request, response, next) => {
  try {
    const user = await authenticatedUser(request)
    const { organizationId } = request.params
    const membership = await activeMembership(organizationId, user.uid)
    if (!['hr_admin', 'org_admin'].includes(membership.role)) throw new ApiError(403, 'Only HR and organization admins can review survey results.')
    const data = (await adminDb.doc(`organizations/${organizationId}/surveySummaries/current`).get()).data() || { responseCount: 0 }
    const count = Number(data.responseCount || 0)
    if (count < 5) return response.json({ responseCount: count, published: false })
    response.json({ responseCount: count, published: true, jobSatisfaction: round(data.jobSatisfactionTotal / count), workLifeBalance: round(data.workLifeBalanceTotal / count), environmentSatisfaction: round(data.environmentSatisfactionTotal / count), intentToStay: round(data.intentToStayTotal / count), manageableWorkloadPercent: Math.round((data.manageableWorkloadCount / count) * 100) })
  } catch (error) { next(error) }
})

app.use((error, _request, response, _next) => {
  const status = error instanceof ApiError ? error.status : 500
  if (status === 500) console.error(error)
  response.status(status).json({ error: status === 500 ? 'Internal server error.' : error.message })
})

class ApiError extends Error { constructor(status, message) { super(message); this.status = status } }
const round = (value) => Math.round(value * 10) / 10
app.listen(port, () => console.log(`Office KPI Tracker API listening on ${port}`))
