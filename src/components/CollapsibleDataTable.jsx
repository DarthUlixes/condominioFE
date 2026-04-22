import { useMemo, useState } from "react";

export function CollapsibleDataTable({ columns, rows, emptyText = "Sin registros." }) {
  const [expanded, setExpanded] = useState(false);
  const hasMany = rows.length > 5;
  const visibleRows = useMemo(() => {
    if (!hasMany || expanded) {
      return rows;
    }
    return rows.slice(0, 5);
  }, [rows, hasMany, expanded]);

  return (
    <div className="collapsible-table-wrap">
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={`${c.label}-${i}`}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="muted">
                  {emptyText}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((c, i) => (
                    <td key={`${row.id}-${i}`}>{c.render(row)}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {hasMany ? (
        <button type="button" className="btn ghost small-btn collapsible-table-toggle" onClick={() => setExpanded((v) => !v)}>
          {expanded ? "Minimizar (ver 5)" : `Ver todas (${rows.length})`}
        </button>
      ) : null}
    </div>
  );
}
