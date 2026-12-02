import { useRef } from 'react'
import { useScrollEdges } from '../hooks/useScrollEdges'

// The horizontally-scrollable tab strip on /profile and the admin
// dashboard. `badges` optionally maps a tab key to a count shown beside its
// label (hidden when zero).
export function ProfileTabs({ tabs, activeTab, onChange, badges = {} }) {
  const tabsRef = useRef(null)
  const { atStart, atEnd } = useScrollEdges(tabsRef)

  return (
    <div
      className={`profile-tabs${atStart ? '' : ' fade-left'}${atEnd ? '' : ' fade-right'}`}
      ref={tabsRef}
      role="tablist"
    >
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.key}
          className={`profile-tab${activeTab === tab.key ? ' active' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href={`/icons.svg#${tab.icon}`}></use>
          </svg>
          {tab.label}
          {badges[tab.key] > 0 && <span className="tab-badge">{badges[tab.key]}</span>}
        </button>
      ))}
    </div>
  )
}
