import { addDoc, collection, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, writeBatch, type FirestoreError, type Unsubscribe } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { getFirebaseServices } from '../lib/firebase'
import { firestorePaths } from '../lib/firestore-paths'
import type { KpiDefinition, KpiEntry, MetricUnit, Priority, ReportingFrequency } from '../domain/types'
import type { KpiCsvRow } from '../domain/csv'
import { validateKpiDefinition, validateKpiEntry } from '../domain/validation'

export function subscribeToKpis(organizationId: string, onData: (kpis: KpiDefinition[]) => void, onError: (error: FirestoreError) => void): Unsubscribe {
  const { db } = getFirebaseServices()
  return onSnapshot(query(collection(db, firestorePaths.kpis(organizationId)), orderBy('updatedAt', 'desc')), (snapshot) => onData(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as KpiDefinition)), onError)
}

export function subscribeToLatestKpiEntry(organizationId: string, kpiId: string, onData: (entry: KpiEntry | null) => void, onError: (error: FirestoreError) => void): Unsubscribe {
  const { db } = getFirebaseServices()
  const entriesQuery = query(collection(db, firestorePaths.kpiEntries(organizationId, kpiId)), orderBy('measuredOn', 'desc'), limit(1))
  return onSnapshot(entriesQuery, (snapshot) => {
    const latest = snapshot.docs[0]
    onData(latest ? ({ id: latest.id, ...latest.data() } as KpiEntry) : null)
  }, onError)
}

export function subscribeToKpiHistory(organizationId: string, kpiId: string, onData: (entries: KpiEntry[]) => void, onError: (error: FirestoreError) => void): Unsubscribe {
  const { db } = getFirebaseServices()
  const entriesQuery = query(collection(db, firestorePaths.kpiEntries(organizationId, kpiId)), orderBy('measuredOn', 'desc'), limit(12))
  return onSnapshot(entriesQuery, (snapshot) => onData(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as KpiEntry)), onError)
}

export type CreateKpiInput = {
  title: string
  category: string
  target: number
  unit: MetricUnit
  lowerIsBetter: boolean
  priority: Priority
  frequency: ReportingFrequency
  description: string | null
}

export async function createKpiDefinition(organizationId: string, user: User, input: CreateKpiInput): Promise<string> {
  const errors = validateKpiDefinition(input)
  if (errors.length) throw new Error(errors.join(' '))
  const { db } = getFirebaseServices()
  const record = {
    title: input.title.trim(), category: input.category.trim(), target: input.target,
    unit: input.unit, lowerIsBetter: input.lowerIsBetter, priority: input.priority,
    frequency: input.frequency, description: input.description?.trim() || null,
    ownerId: user.uid, ownerName: user.displayName || user.email || null,
    active: true, createdBy: user.uid, schemaVersion: 1,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }
  const reference = await addDoc(collection(db, firestorePaths.kpis(organizationId)), record)
  return reference.id
}

export async function updateKpiDefinition(organizationId: string, kpi: KpiDefinition, input: CreateKpiInput): Promise<void> {
  const errors = validateKpiDefinition(input)
  if (errors.length) throw new Error(errors.join(' '))
  const { db } = getFirebaseServices()
  await updateDoc(doc(db, firestorePaths.kpi(organizationId, kpi.id)), {
    title: input.title.trim(), category: input.category.trim(), target: input.target,
    unit: input.unit, lowerIsBetter: input.lowerIsBetter, priority: input.priority,
    frequency: input.frequency, description: input.description?.trim() || null,
    updatedAt: serverTimestamp(),
  })
}

export async function setKpiActive(organizationId: string, kpiId: string, active: boolean): Promise<void> {
  const { db } = getFirebaseServices()
  await updateDoc(doc(db, firestorePaths.kpi(organizationId, kpiId)), { active, updatedAt: serverTimestamp() })
}

export type SubmitKpiEntryInput = Pick<KpiEntry, 'value' | 'targetAtEntry' | 'measuredOn' | 'notes'>

export async function submitKpiEntry(organizationId: string, kpiId: string, user: User, input: SubmitKpiEntryInput): Promise<string> {
  const errors = validateKpiEntry(input)
  if (errors.length) throw new Error(errors.join(' '))
  const { db } = getFirebaseServices()
  const record = {
    kpiId, value: input.value, targetAtEntry: input.targetAtEntry,
    measuredOn: input.measuredOn, notes: input.notes?.trim() || null,
    submittedBy: user.uid, submittedAt: serverTimestamp(), updatedAt: serverTimestamp(), schemaVersion: 1,
  }
  const reference = await addDoc(collection(db, firestorePaths.kpiEntries(organizationId, kpiId)), record)
  return reference.id
}

export async function replaceActiveKpiDataset(organizationId: string, user: User, rows: KpiCsvRow[]) {
  const { db } = getFirebaseServices()
  const current = await getDocs(collection(db, firestorePaths.kpis(organizationId)))
  const activeKpis = current.docs.map((item) => ({ id: item.id, ...item.data() }) as KpiDefinition).filter((kpi) => kpi.active)
  const definitions = new Map<string, KpiCsvRow>()
  rows.forEach((row) => definitions.set(row.title.trim().toLowerCase(), row))
  const errors = [...definitions.values()].flatMap((row) => validateKpiDefinition(row))
  if (errors.length) throw new Error(errors.join(' '))

  // Archive first so the dashboard switches to one active organization dataset.
  // Measurement documents remain intact under their archived KPI definitions.
  for (const kpi of activeKpis) await setKpiActive(organizationId, kpi.id, false)
  return importKpiCsvRows(organizationId, user, rows)
}
export async function importKpiCsvRows(organizationId: string, user: User, rows: KpiCsvRow[]) {
  const { db } = getFirebaseServices()
  const current = await getDocs(collection(db, firestorePaths.kpis(organizationId)))
  const existingKpis = current.docs.map((item) => ({ id: item.id, ...item.data() }) as KpiDefinition)
  const known = new Map(existingKpis.filter((kpi) => kpi.active).map((kpi) => [kpi.title.trim().toLowerCase(), kpi]))
  const archived = existingKpis.filter((kpi) => !kpi.active)
  const groups = new Map<string, KpiCsvRow[]>()
  rows.forEach((row) => groups.set(row.title.toLowerCase(), [...(groups.get(row.title.toLowerCase()) ?? []), row]))
  const imported = new Map<string, { id: string; title: string }>()
  let createdKpis = 0
  let reactivatedKpis = 0
  for (const [key, group] of groups) {
    const sample = group[0]
    const current = known.get(key)
    if (current) {
      const matches = current.category === sample.category && current.target === sample.target && current.unit === sample.unit && current.lowerIsBetter === sample.lowerIsBetter && current.frequency === sample.frequency && current.priority === sample.priority
      if (!matches) throw new Error(`KPI "${sample.title}" already exists with a different definition; import it into a fresh workspace or align its definition first.`)
      imported.set(key, { id: current.id, title: current.title })
      continue
    }
    const priorDefinition = archived.find((kpi) => kpi.title.trim().toLowerCase() === key && kpi.category === sample.category && kpi.target === sample.target && kpi.unit === sample.unit && kpi.lowerIsBetter === sample.lowerIsBetter && kpi.frequency === sample.frequency && kpi.priority === sample.priority)
    if (priorDefinition) {
      await setKpiActive(organizationId, priorDefinition.id, true)
      imported.set(key, { id: priorDefinition.id, title: priorDefinition.title })
      reactivatedKpis++
      continue
    }
    const errors = validateKpiDefinition(sample)
    if (errors.length) throw new Error(errors.join(' '))
    const id = await createKpiDefinition(organizationId, user, sample)
    imported.set(key, { id, title: sample.title })
    createdKpis++
  }

  const candidates = rows.map((row) => {
    const kpi = imported.get(row.title.toLowerCase())!
    const slug = encodeURIComponent(kpi.title).replaceAll('%', '_').slice(0, 120)
    const entryId = `csv-${slug}-${row.measuredOn}`
    return { row, kpiId: kpi.id, entryId }
  })
  const missing: typeof candidates = []
  for (let index = 0; index < candidates.length; index += 20) {
    const chunk = candidates.slice(index, index + 20)
    const snapshots = await Promise.all(chunk.map(({ row, kpiId, entryId }) => getDoc(doc(db, firestorePaths.kpiEntries(organizationId, kpiId), entryId))))
    chunk.forEach((candidate, offset) => { if (!snapshots[offset].exists()) missing.push(candidate) })
  }
  if (missing.length) {
    // Firestore security rules read each KPI definition while validating an
    // entry write. Large batches spanning many KPIs can exceed the 20 rule
    // document-access limit even when they are below the 500-write limit.
    // Keep each commit to at most eight KPI documents so measurements can be
    // imported reliably for larger organizations.
    const entriesByKpi = new Map<string, typeof missing>()
    missing.forEach((candidate) => entriesByKpi.set(candidate.kpiId, [...(entriesByKpi.get(candidate.kpiId) ?? []), candidate]))
    const kpiGroups = [...entriesByKpi.values()]
    for (let index = 0; index < kpiGroups.length; index += 8) {
      const batch = writeBatch(db)
      kpiGroups.slice(index, index + 8).flat().forEach(({ row, kpiId, entryId }) => batch.set(doc(db, firestorePaths.kpiEntries(organizationId, kpiId), entryId), {
        kpiId, value: row.value, targetAtEntry: row.target, measuredOn: row.measuredOn,
        notes: row.description, submittedBy: user.uid, submittedAt: serverTimestamp(), updatedAt: serverTimestamp(), schemaVersion: 1,
      }))
      await batch.commit()
    }
  }
  return { createdKpis, reactivatedKpis, importedEntries: missing.length, skippedEntries: rows.length - missing.length }
}
