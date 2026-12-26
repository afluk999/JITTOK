import type { SizeChart as Chart } from "@/data/sizeCharts";

export default function SizeChart({ chart, selected, sizes }: { chart: Chart; selected?: string; sizes?: string[] }) {
  // Leave out sizes this product is not sold in.
  const offered = chart.rows.filter(([size]) => sizes?.includes(size));
  const rows = offered.length > 0 ? offered : chart.rows;
  return <>
    <table className="jt-chart">
      <caption className="jt-sr">{chart.name} measurements in inches</caption>
      <thead><tr><th scope="col">Size</th>{chart.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map(([size, ...values]) => (
        <tr key={size} data-on={size === selected}><th scope="row">{size}</th>{values.map((value, index) => <td key={index}>{value}&Prime;</td>)}</tr>
      ))}</tbody>
    </table>
    <p>All measurements are in inches. {chart.tolerance}</p>
  </>;
}
