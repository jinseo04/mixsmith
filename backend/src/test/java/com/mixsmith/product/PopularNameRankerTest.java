package com.mixsmith.product;

import com.mixsmith.product.PopularNameRanker.Candidate;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** 검색창 '혹시 이 이름을 찾으시나요?' 추천 순서 */
class PopularNameRankerTest {

    private final List<Candidate> candidates = List.of(
            new Candidate("타이레놀정500밀리그람(아세트아미노펜)", 10),
            new Candidate("타이레놀콜드-에스정", 3),
            new Candidate("아세트아미노펜정500밀리그램", 1),
            new Candidate("어린이타이레놀산160밀리그램(아세트아미노펜)", 5),
            new Candidate("판콜에이내복액", 0)); // 판정에 안 쓰였으면 추천하지 않음

    /** 괄호 속 성분명에만 들어간 글자로는 추천하지 않는다 */
    @Test
    void 괄호_속_성분명은_비교에서_뺀다() {
        assertEquals(List.of("아세트아미노펜정500밀리그램"), PopularNameRanker.rank(candidates, "아세", 3));
    }

    /** 입력으로 시작하는 이름이 먼저, 그다음 중간에 들어간 이름. 같은 그룹은 판정 횟수 순 */
    @Test
    void 시작_일치가_먼저_그다음_횟수순() {
        assertEquals(List.of("타이레놀정500밀리그람(아세트아미노펜)", "타이레놀콜드-에스정", "어린이타이레놀산160밀리그램(아세트아미노펜)"),
                PopularNameRanker.rank(candidates, "타이레놀", 3));
    }

    @Test
    void 띄어쓰기는_무시하고_판정에_안_쓰인_건_제외() {
        assertEquals(List.of("타이레놀콜드-에스정"), PopularNameRanker.rank(candidates, "타이레놀 콜드", 3));
        assertEquals(List.of(), PopularNameRanker.rank(candidates, "판콜", 3));
    }
}
