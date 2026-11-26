
import Icon from "./Icon.jsx";

export default function RecordTable({
  columns = [],
  rows = [],
  onView,
  onEdit,
  onRemove,
  empty = "No records found.",
}) {
  if (rows.length === 0) {
    return <p className="empty">{empty}</p>;
  }

  const getRowKey = (row) =>
    row.studentID ?? row.teacherID ?? row.classID ?? row.id;

  const handleRemove = (row) => {
    const name = [row.FirstName, row.LastName]
      .filter(Boolean)
      .join(" ");

    const confirmed = window.confirm(
      `Are you sure you want to delete ${name || "this record"}?`
    );

    if (confirmed) {
      onRemove(row);
    }
  };

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.label}>{column.label}</th>
            ))}
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr key={getRowKey(row) ?? index}>
              {columns.map((column) => (
                <td key={column.label}>
                  {column.render
                    ? column.render(row)
                    : row[column.key]}
                </td>
              ))}

              <td>
                <div className="table-actions">
                  {onView && (
                    <button
                      type="button"
                      className="icon-btn"
                      title="View record"
                      aria-label="View record"
                      onClick={() => onView(row)}
                    >
                      <Icon name="eye" />
                    </button>
                  )}

                  {onEdit && (
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit record"
                      aria-label="Edit record"
                      onClick={() => onEdit(row)}
                    >
                      <Icon name="edit" />
                    </button>
                  )}

                  {onRemove && (
                    <button
                      type="button"
                      className="icon-btn"
                      title="Delete record"
                      aria-label="Delete record"
                      onClick={() => handleRemove(row)}
                    >
                      <Icon name="trash" />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
