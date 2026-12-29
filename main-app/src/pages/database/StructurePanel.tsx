import { css } from '@emotion/css';
import type { TableStructure } from '../../api/database';
import CellValue from './CellValue';
import { databaseUi as ui } from './styles';

const summary = css({
  margin: '0 0 12px',
});

function yesNo(value: boolean) {
  return value ? '是' : '否';
}

function StructurePanel({ structure }: { structure: TableStructure }) {
  return (
    <section data-testid="structure-panel">
      <p className={`${ui.muted} ${summary}`}>
        表结构来自 PostgreSQL <code>information_schema</code>，共{' '}
        {structure.columns.length} 列
        {structure.primaryKey.length > 0
          ? `，主键：${structure.primaryKey.join('、')}`
          : '，没有主键'}
        。
      </p>

      <div className={ui.tableWrap}>
        <table className={ui.table}>
          <thead>
            <tr>
              <th>列名</th>
              <th>类型</th>
              <th>可空</th>
              <th>默认值</th>
              <th>主键</th>
              <th>自增</th>
            </tr>
          </thead>
          <tbody>
            {structure.columns.map((column) => (
              <tr key={column.name}>
                <td>
                  <span className={ui.mono}>{column.name}</span>
                </td>
                <td>
                  <span className={ui.mono}>{column.dataType}</span>
                </td>
                <td>{yesNo(column.nullable)}</td>
                <td>
                  <span className={ui.mono}>
                    <CellValue value={column.defaultValue} />
                  </span>
                </td>
                <td>{yesNo(column.isPrimaryKey)}</td>
                <td>{yesNo(column.isIdentity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default StructurePanel;
