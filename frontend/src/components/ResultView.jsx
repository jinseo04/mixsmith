import { Link } from 'react-router-dom';
import { LEVEL, TYPE_LABEL, levelOf } from '../labels.js';

const ISSUE_LABEL = {
  DUR_TABOO: '병용금기',
  SAME_INGREDIENT: '같은 성분 중복',
  EFFICACY_DUP: '효능군 중복',
  FOOD_INTERACTION: '음식 상호작용',
};

const EVIDENCE_LABEL = {
  OFFICIAL: '공식 데이터',
  CALC: '성분 비교 계산',
  TEAM: '팀 키워드 사전(참고)',
};

/** /api/check 응답 표시. complete=false 이고 문제가 없으면 '안전'이 아니라 '일부 확인 불가' */
export default function ResultView({ result, showSaved = true }) {
  if (!result) return null;
  const unknown = !result.complete && result.issues.length === 0;
  const head = levelOf(result.overallLevel, result.complete, result.issues.length);

  return (
    <section className="result">
      <div className={`light ${head.cls}`}>
        <span className="dot" />
        <strong>{head.label}</strong>
        <span className="muted">
          {result.issues.length ? `문제 ${result.issues.length}건` : unknown ? '확인하지 못한 항목이 있어요' : '발견된 문제가 없어요'}
        </span>
        {showSaved && result.historyId && (
          <span className="muted">· <Link to={`/history/${result.historyId}`}>판정 기록</Link>에 저장됨</span>
        )}
      </div>

      {result.issues.map((issue, i) => (
        <article key={i} className={`issue ${LEVEL[issue.level].cls}`}>
          <div className="issue-head">
            <span className={`badge ${LEVEL[issue.level].cls}`}>{LEVEL[issue.level].label}</span>
            <strong>{ISSUE_LABEL[issue.issueType]}</strong>
            <span className="muted">{issue.products.join(' + ')}</span>
          </div>
          <p>{issue.description}</p>
          {issue.ingredients?.length > 0 && <p className="muted">성분: {issue.ingredients.join(', ')}</p>}
          {issue.evidenceText && <blockquote>{issue.evidenceText}</blockquote>}
          <p className="source">근거: {EVIDENCE_LABEL[issue.evidenceType]} · {issue.source}</p>
        </article>
      ))}

      {result.warnings.length > 0 && (
        <div className="warnings">
          <strong>확인하지 못한 항목</strong>
          <ul>
            {result.warnings.map((w, i) => <li key={i}>[{w.api}] {w.message}</li>)}
          </ul>
        </div>
      )}

      <details>
        <summary>품목별 성분 보기</summary>
        <ul>
          {result.products.map((p) => (
            <li key={p.type + p.externalId}>
              <strong>{p.name}</strong> <span className="muted">({TYPE_LABEL[p.type] || p.type})</span>
              <div className="muted">{p.ingredients.length ? p.ingredients.join(', ') : '비교할 성분 없음'}</div>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
