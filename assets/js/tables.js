const STACKED_TABLES = ".doc-body .stack-table table";

function stack(table) {
	const labels = [...table.querySelectorAll("thead th")].map((header) => header.textContent.trim());
	table.setAttribute("role", "table");
	table.querySelectorAll("thead, tbody").forEach((group) => group.setAttribute("role", "rowgroup"));
	table.querySelectorAll("tr").forEach((row) => row.setAttribute("role", "row"));
	table.querySelectorAll("th").forEach((header) => header.setAttribute("role", "columnheader"));
	table.querySelectorAll("tbody tr").forEach((row) => {
		[...row.cells].forEach((cell, index) => {
			cell.setAttribute("role", "cell");
			cell.dataset.label = labels[index] ?? "";
		});
	});
}

document.querySelectorAll(STACKED_TABLES).forEach(stack);
