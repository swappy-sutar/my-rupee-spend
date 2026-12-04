import { formatDayGroupLabel, toDateInputValue } from '../../utils/dateUtils';
import { MemoryCard } from './MemoryCard';

export function RecordTimeline({
  records = [],
  timeZone = 'Asia/Kolkata',
  hideDetailsInPreviews = false,
}) {
  const monthGroups = [];
  const monthMap = new Map();

  for (const record of records) {
    const ymd = toDateInputValue(record.recordDate, timeZone) || 'unknown';
    const monthHeader = new Intl.DateTimeFormat('en-IN', {
      timeZone,
      month: 'long',
      year: 'numeric',
    })
      .format(new Date(record.recordDate))
      .toUpperCase();

    let mGroup = monthMap.get(monthHeader);
    if (!mGroup) {
      mGroup = { monthHeader, dayGroups: [], dayMap: new Map() };
      monthMap.set(monthHeader, mGroup);
      monthGroups.push(mGroup);
    }

    let dGroup = mGroup.dayMap.get(ymd);
    if (!dGroup) {
      dGroup = {
        ymd,
        label: formatDayGroupLabel(ymd, timeZone),
        items: [],
      };
      mGroup.dayMap.set(ymd, dGroup);
      mGroup.dayGroups.push(dGroup);
    }
    dGroup.items.push(record);
  }

  return (
    <div className="space-y-6">
      {monthGroups.map((mg) => (
        <section key={mg.monthHeader} className="space-y-3">
          <h3 className="text-xs font-bold tracking-wider" style={{ color: 'var(--rm-pink)' }}>
            {mg.monthHeader}
          </h3>
          <div className="space-y-4">
            {mg.dayGroups.map((dg) => (
              <div key={dg.ymd} className="space-y-2">
                <p className="text-xs font-semibold" style={{ color: 'var(--rm-text)' }}>
                  {dg.label}
                </p>
                <div className="space-y-2">
                  {dg.items.map((record) => (
                    <MemoryCard
                      key={record.id}
                      record={record}
                      timeZone={timeZone}
                      hideDetailsInPreviews={hideDetailsInPreviews}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
