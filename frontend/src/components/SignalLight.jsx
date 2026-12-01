/**
 * 신호등: 위에서부터 위험(빨강)·주의(노랑)·안전(초록) 3칸. 지금 등급의 칸만 켜진다.
 * cls = 'danger' | 'caution' | 'safe' | 'unknown'(모두 꺼짐). 등급은 색만이 아니라 옆의 글자로도 표시한다.
 * horizontal: 가로 모양 (내 복용 목록의 점검 배너)
 */
export default function SignalLight({ cls = 'unknown', horizontal = false }) {
  return (
    <div className={`signal ${cls}${horizontal ? ' horizontal' : ''}`} aria-hidden="true">
      <span className="lamp red" />
      <span className="lamp yellow" />
      <span className="lamp green" />
    </div>
  );
}
