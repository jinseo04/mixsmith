package com.mixsmith.check;

/** 신호등 등급. rank가 클수록 위험 */
public enum RiskLevel {
    SAFE(0), CAUTION(1), DANGER(2);

    private final int rank;

    RiskLevel(int rank) {
        this.rank = rank;
    }

    public int rank() {
        return rank;
    }
}
