package com.mixsmith.product;

import java.util.regex.Pattern;

/**
 * 공공 API 제품명을 화면에 보여 줄 이름으로 다듬는다.
 * 허가정보에는 "(수출명:Newplatin Inj.1mg/mL, Cytosplat ...)"처럼 수출용 이름이 길게 붙은 약이 있어
 * 화면이 지저분해지고 product.name(200자)을 넘겨 저장이 실패하기도 했다. 약 이름과 괄호 속 성분명은 그대로 둔다.
 */
public final class ProductNames {

    /** DB 칸 길이 (Product.name length = 200) */
    static final int MAX_LENGTH = 200;

    /** "(수출명: ...)" 괄호가 닫히지 않고 잘린 경우도 끝까지 지운다 */
    private static final Pattern EXPORT_NAME = Pattern.compile("\\(\\s*수출명\\s*[:：][^)]*\\)?");
    /** "(수출용)", "<전량수출용>", "[수출용]" 같은 표시 */
    private static final Pattern EXPORT_MARK = Pattern.compile("[(<\\[]\\s*(전량)?\\s*수출용\\s*[)>\\]]");
    private static final Pattern SPACES = Pattern.compile("\\s{2,}");

    private ProductNames() {
    }

    public static String display(String raw) {
        if (raw == null) {
            return "";
        }
        String name = EXPORT_NAME.matcher(raw).replaceAll("");
        name = EXPORT_MARK.matcher(name).replaceAll("");
        name = SPACES.matcher(name).replaceAll(" ").trim();
        if (name.isEmpty()) {
            name = raw.trim(); // 다 지워지면 원래 이름을 쓴다
        }
        return name.length() > MAX_LENGTH ? name.substring(0, MAX_LENGTH) : name;
    }
}
