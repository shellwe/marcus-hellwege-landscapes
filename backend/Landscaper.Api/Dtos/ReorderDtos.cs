namespace Landscaper.Api.Dtos;

/// <summary>
/// One row's new position, used by the batch reorder endpoints.
///
/// Reordering is deliberately NOT done through the normal PUT endpoints: those
/// are full replaces that require every field, so using them here would mean
/// sending a whole Category or Photo per moved row (clobbering any concurrent
/// edit with stale values), one request per row, with no transaction around
/// the set. One drag can move every row in a collection, so this takes the
/// whole new ordering at once and saves it in a single SaveChangesAsync.
/// </summary>
public record ReorderItem(int Id, int SortOrder);
