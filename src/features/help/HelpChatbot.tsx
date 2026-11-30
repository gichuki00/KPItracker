import { useEffect, useRef, useState, type FormEvent } from 'react'

type Message = { id: number; role: 'assistant' | 'user'; text: string }
type HelpTopic = 'import' | 'chartCounts' | 'charts' | 'history' | 'calculation' | 'status' | 'currency' | 'workspace' | 'invitations' | 'access' | 'account' | 'survey' | 'export' | 'definitions' | 'interface' | 'general' | 'outside'

const starter = 'Hi! I can help with KPI charts, count labels, score calculations, status colors, history, currency, imports, and workspace access.'

function inferTopic(question: string): HelpTopic | null {
  const text = question.toLowerCase().normalize('NFKD').replace(/[’']/g, '').replace(/[^a-z0-9%$]+/g, ' ').replace(/\s+/g, ' ').trim()
  const padded = ` ${text} `
  const has = (...terms: string[]) => terms.some((term) => padded.includes(` ${term} `))

  const chartContext = has('chart', 'charts', 'graph', 'graphs', 'dashboard', 'donut', 'pie', 'bar', 'category', 'status', 'kpi')
  if (chartContext && has('count', 'counts', 'how many', 'number of', 'total', 'quantity')) return 'chartCounts'
  if (has('csv', 'import', 'upload', 'spreadsheet', 'file', 'bring in', 'load my', 'loaded my', 'put it in', 'measurement missing', 'values missing', 'latest value', 'no data', 'no measurements', 'duplicate')) return 'import'
  if (has('exchange rate', 'kes', 'ksh', 'shilling', 'shillings', 'usd', 'dollar', 'dollars', 'currency', 'money', 'converted')) return 'currency'
  if (has('average', 'mean', 'score calculation', 'score calculated', 'calculate', 'calculation', 'calculated', 'formula', 'attainment', 'percentage of target', 'percent of target', 'difference between value and score')) return 'calculation'
  if (has('history', 'trend', 'past month', 'previous month', 'older result', 'over time', 'performance history', 'dashed line', 'target line', 'change vs previous')) return 'history'
  if (has('status', 'colour', 'color', 'at par', 'on par', 'par status', 'target', 'score', 'below', 'above', 'green', 'amber', 'red', 'threshold')) return 'status'
  if (has('chart', 'charts', 'graph', 'graphs', 'visual', 'pie', 'bar chart', 'dashboard', 'blank', 'empty', 'nothing shows', 'not showing', 'cant see', 'cannot see', 'not visible', 'wont appear', 'still no')) return 'charts'
  if (has('organization', 'organisation', 'workspace', 'company', 'another org', 'another one', 'switch', 'replace the active', 'change org', 'new org')) return 'workspace'
  if (has('invite', 'colleague', 'member', 'join link')) return 'invitations'
  if (has('permission', 'role', 'access denied', 'insufficient permission', 'not allowed', 'who can import', 'who can edit')) return 'access'
  if (has('sign in', 'signin', 'login', 'log in', 'account', 'google', 'signed out')) return 'account'
  if (has('survey', 'pulse', 'anonymous', 'employee')) return 'survey'
  if (has('export', 'download report', 'download csv', 'save report')) return 'export'
  if (has('create kpi', 'new kpi', 'edit kpi', 'kpi definition', 'unit', 'frequency', 'priority', 'what is a kpi', 'what does kpi mean')) return 'definitions'
  if (has('ui', 'ux', 'interface', 'layout', 'button', 'screen', 'find', 'where', 'navigation', 'design', 'page', 'menu', 'cant find', 'cannot find', 'wheres')) return 'interface'
  if (has('data', 'value', 'number', 'figure', 'result', 'doesnt show', 'doesnt appear', 'not there', 'missing')) return 'import'

  // Only redirect when the request clearly names a non-app topic and contains
  // no KPI Tracker topic. Short or vague messages stay eligible for context.
  if (has('weather', 'recipe', 'football score', 'movie recommendation', 'write my essay', 'stock price', 'travel itinerary')) return 'outside'
  return null
}

function replyFor(topic: HelpTopic): string {
  switch (topic) {
    case 'import':
      return 'Open KPI management and import one organization’s CSV at a time. Each row needs a KPI name, category, value, target, and date. Import periods in date order. If definitions match, later files add dated history; if the app offers to replace the active KPI set, the previous set is archived, so replace it only when that is intended.'
    case 'chartCounts':
      return 'The numbers count KPIs, not individual transactions or units. In Status distribution, each number is how many scored KPIs currently fall in that status, using each KPI’s latest result. In Average score by category, “4 KPIs” means four scored KPIs are included in that category’s average. If a KPI’s unit is count, its raw measurement is a quantity such as items processed.'
    case 'charts':
      return 'The Live KPI dashboard has four views: Status distribution counts KPIs by latest status; Average score by category compares category attainment with the 100% target marker; Largest gaps to target shows the five lowest scores; Organization history comparison plots dated results against the target saved for each period. Charts need KPI targets and dated measurements. Set Category to All categories to include the full workspace.'
    case 'history':
      return 'The Organization history comparison chart uses the selected KPI’s dated measurements. Each point is shown as a percentage of its saved target; the dashed 100% line means at target. The cards above it compare the latest and previous records and show their change in percentage points. Import more dated periods to extend the trend.'
    case 'calculation':
      return 'For a higher-is-better KPI, score = measurement ÷ target × 100. For a lower-is-better KPI, score = target ÷ measurement × 100. 100% is at target; above 100% exceeds it. The overall dashboard average caps each KPI at 100% before averaging, while category averages can show scores above 100%.'
    case 'status':
      return 'Status uses the latest measurement against its target: above 100% is Above target, exactly 100% is At par, 75% to below 100% is Near target, and below 75% is Below target. For a metric where lower values are better—such as time or defects—enable Lower values are better in its definition.'
    case 'currency':
      return 'USD ($) measurements display as KSh using the USD→KES rate shown on the dashboard. You can change that reporting rate; the app changes the display and export conversion, not the saved measurement. KES measurements display as KSh directly.'
    case 'workspace':
      return 'Each organization has a separate workspace and KPI history. Switch to the intended organization before importing. Replacing its active KPI set archives the old definitions and history; it does not delete them.'
    case 'invitations':
      return 'An organization admin can invite a colleague in the Invite colleagues panel. Enter their work email, choose a role, and create the invitation. They should open the join link while signed in with that same email.'
    case 'access':
      return 'KPI imports and definition changes require a manager, HR admin, or organization admin role in the selected workspace. Employees can submit measurements; viewers can only review. If you should have a management role, ask an organization admin to check your active membership.'
    case 'account':
      return 'Choose Continue with Google to sign in. If the wrong account opens, use Switch Google account in the workspace header, then sign in with the account that belongs to the organization.'
    case 'survey':
      return 'The Employee pulse section accepts one anonymous response per account. HR survey results appear after at least five responses.'
    case 'export':
      return 'Use Export CSV on the Live KPI dashboard to download the visible KPI rows. The selected category filter affects which rows are exported. Monetary values are exported in KES for reporting, with the original unit and conversion rate included.'
    case 'definitions':
      return 'A KPI definition sets its name, category, target, unit, reporting frequency, priority, and whether lower values are better. Measurements are dated results for that KPI. Changing a target later does not rewrite the target stored with older history points.'
    case 'interface':
      return 'I can walk you through the screens and controls. Tell me what you’re trying to do or what you can see on the page, and I’ll point you to the right place.'
    case 'outside':
      return 'I’m set up to help with Office KPI Tracker: KPI definitions, chart counts and scores, history, currency, imports, access, workspaces, invitations, sign-in, and the employee pulse.'
    default:
      return 'I can help you find your way around the tracker. What are you trying to do: import a file, see a chart, check a KPI’s history, or switch organizations?'
  }
}

function followUpFor(topic: HelpTopic): string {
  switch (topic) {
    case 'import': return 'If you already selected the file, what message appears under Import CSV? It will say whether the measurements loaded or explain what needs fixing.'
    case 'chartCounts': return 'Which chart are you looking at—Status distribution or Average score by category?'
    case 'charts': return 'What do you see in the Latest column? A dash means the app has no measurement to plot yet.'
    case 'history': return 'If the history section is empty, does the KPI have more than one dated measurement?'
    case 'calculation': return 'Which KPI and target are you looking at? I can explain its score from those two values.'
    case 'workspace': return 'Which organization name appears at the top of the page?'
    case 'account': return 'If sign-in keeps opening the wrong account, what email is shown after sign-in?'
    case 'invitations': return 'If the invitation is not working, check that the invitee is signed in with the same email address.'
    case 'access': return 'What role does your membership show in the selected organization?'
    default: return 'Tell me what message or control you see and I’ll guide you from there.'
  }
}

export function HelpChatbot() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<Message[]>([{ id: 0, role: 'assistant', text: starter }])
  const sequence = useRef(1)
  const lastTopic = useRef<HelpTopic | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, open])

  function send(text: string) {
    const question = text.trim().slice(0, 300)
    if (!question) return
    const inferred = inferTopic(question)
    const previous = lastTopic.current
    const topic = inferred ?? (previous && previous !== 'outside' && previous !== 'general' ? previous : 'general')
    const answer = inferred === null && topic !== 'general'
      ? `Got it. ${followUpFor(topic)}`
      : replyFor(topic)
    if (topic !== 'outside' && topic !== 'general') lastTopic.current = topic
    const id = sequence.current
    sequence.current += 2
    setMessages((current) => [...current, { id, role: 'user' as const, text: question }, { id: id + 1, role: 'assistant' as const, text: answer }].slice(-25))
    setDraft('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    send(draft)
  }

  return <div className="help-chat">
    {open && <section id="help-chat-panel" className="help-chat-panel" aria-label="Office KPI Tracker help" onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false) }}>
      <header className="help-chat-header"><div><strong>App help</strong><span>Office KPI Tracker</span></div><button type="button" className="help-chat-close" aria-label="Close app help" onClick={() => setOpen(false)}>×</button></header>
      <div className="help-chat-messages" ref={listRef} role="log" aria-live="polite" aria-relevant="additions text">
        {messages.map((message) => <p key={message.id} className={`help-chat-message ${message.role}`}>{message.text}</p>)}
      </div>
      <div className="help-chat-suggestions" aria-label="Suggested questions">
        <button type="button" onClick={() => send('What do the counts in KPI charts mean?')}>Chart counts</button>
        <button type="button" onClick={() => send('How is a KPI score calculated?')}>Score formula</button>
        <button type="button" onClick={() => send('Why are my charts empty?')}>Empty charts</button>
      </div>
      <form className="help-chat-form" onSubmit={submit}><label className="sr-only" htmlFor="help-chat-input">Ask about this app</label><input id="help-chat-input" ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={300} placeholder="Ask about this app…" /><button type="submit" disabled={!draft.trim()}>Send</button></form>
      <p className="help-chat-scope">Answers are limited to this app. No KPI data is sent.</p>
    </section>}
    <button type="button" className="help-chat-toggle" aria-expanded={open} aria-controls="help-chat-panel" onClick={() => setOpen((value) => !value)}>{open ? 'Close help' : 'App help'}</button>
  </div>
}
