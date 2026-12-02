import { Link } from 'react-router-dom';
import SignalLight from './SignalLight.jsx';
import {
  EVIDENCE_LABEL, HEADLINE, ISSUE_LABEL, ISSUE_SHORT, LEVEL, TYPE_LABEL, byTypeOrder, levelOf, summarize,
} from '../labels.js';

/** 출처가 주소(http…)면 새 창으로 여는 링크로, 아니면 그대로 글자로 */
function Source({ source }) {
  if (/^https?:\/\//.test(source || '')) {
    return <a href={source} target="_blank" rel="noreferrer">출처 보기 ↗</a>;
  }
  return <span>{source}</span>;
}

/** 성분 분해 표의 '관련 경고' 칸: 이 품목·성분이 걸린 문제를 "위험·중복"처럼 짧게 */
function warningsFor(result, product, ingredient) {
  const hits = result.issues.filter((i) => i.products.includes(product.name) && (i.ingredients || []).includes(ingredient));
  return hits.map((i) => `${LEVEL[i.level].label}·${ISSUE_SHORT[i.issueType]}`);
}

/**
 * /api/check 응답 표시 (화면 03 판정 결과, 판정 기록 상세와 같이 쓴다).
 * complete=false 이고 문제가 없으면 '안전'이 아니라 '일부 확인 불가'
 */
export default function ResultView({ result, showSaved = true }) {
  if (!result) return null;
  const head = levelOf(result.overallLevel, result.complete, result.issues.length);
  const sum = summarize(result);
  const products = byTypeOrder(result.products);

  return (
    <section className="result">
      <div className={`verdict ${head.cls}`}>
        <SignalLight cls={head.cls} />
        <div>
          <div className="muted small">종합 판정</div>
          {/* 비교하지 않은 조합이 섞여 있으면 '문제가 없다'고 단정하지 않는다 */}
          <h2 className="verdict-title">
            {head.cls === 'safe' && result.notCompared?.length > 0 ? '안전 — 비교한 조합에서는 문제가 없어요' : HEADLINE[head.cls]}
          </h2>
          <p className="muted">
            위험 {sum.danger}건 · 주의 {sum.caution}건 · {sum.products}개 품목 · 성분 {sum.ingredients}개 분석
          </p>
          {showSaved && result.historyId && (
            <p className="muted small"><Link to={`/history/${result.historyId}`}>판정 기록</Link>에 저장됨</p>
          )}
        </div>
      </div>

      <div className="checked">
        <strong>확인한 품목</strong>
        {products.map((p) => (
          <span key={p.type + p.externalId} className="chip static">{TYPE_LABEL[p.type] || p.type} · {p.name}</span>
        ))}
      </div>

      <h3>어떤 조합이 왜 문제인가요?</h3>
      {result.issues.length === 0 && <p className="muted">발견된 문제가 없어요.</p>}
      {result.issues.map((issue, i) => (
        <article key={i} className={`issue ${LEVEL[issue.level].cls}`}>
          <div className="issue-head">
            <span className={`badge ${LEVEL[issue.level].cls}`}>{LEVEL[issue.level].label}</span>
            <strong>{issue.products.join(' + ')}</strong>
            <span className="muted small">{ISSUE_LABEL[issue.issueType]}</span>
          </div>
          <p>{issue.description}</p>
          {issue.ingredients?.length > 0 && <p className="muted small">성분: {issue.ingredients.join(', ')}</p>}
          {issue.evidenceText && <blockquote>{issue.evidenceText}</blockquote>}
          <p className="source">
            <span className={`evidence ${issue.evidenceType.toLowerCase()}`}>근거: {EVIDENCE_LABEL[issue.evidenceType]}</span>
            <Source source={issue.source} />
          </p>
        </article>
      ))}

      {result.notCompared?.length > 0 && (
        <div className="not-compared-box">
          <strong>비교하지 않은 조합</strong>
          <ul className="not-compared">
            {result.notCompared.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </div>
      )}

      {result.warnings.length > 0 && (
        <div className="warnings">
          <strong>확인하지 못한 항목</strong>
          <ul>
            {result.warnings.map((w, i) => <li key={i}>[{w.api}] {w.message}</li>)}
          </ul>
        </div>
      )}

      <div className="legend">
        <strong>근거 표시 3종</strong>
        <span><span className="evidence official">실선 테두리</span> 식약처 공식 데이터</span>
        <span><span className="evidence calc">점선 테두리</span> 공공데이터로 계산</span>
        <span><span className="evidence team">회색</span> 팀이 출처를 달아 정리한 규칙</span>
      </div>

      <div className="breakdown">
        <h3>성분 분해 결과</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>품목</th><th>성분 (표준명)</th><th>함량</th><th>관련 경고</th></tr>
            </thead>
            <tbody>
              {products.flatMap((p) => {
                const ings = p.ingredients?.length ? p.ingredients : [null];
                return ings.map((ing, idx) => {
                  const warns = ing ? warningsFor(result, p, ing) : [];
                  return (
                    <tr key={p.type + p.externalId + idx}>
                      <td>{idx === 0 ? p.name : ''}</td>
                      <td>{ing || <span className="muted">비교할 성분 없음</span>}</td>
                      <td className="muted">정보 없음</td>
                      <td>{warns.length ? <strong>{warns.join(', ')}</strong> : <span className="muted">—</span>}</td>
                    </tr>
                  );
                });
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
