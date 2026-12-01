package com.mixsmith.member;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MemberRepository extends JpaRepository<Member, Long> {

    Optional<Member> findByEmail(String email);

    boolean existsByEmail(String email);

    /** 관리자 회원 검색: 이메일 또는 닉네임에 검색어가 들어간 회원 (검색어가 없으면 전체) */
    @Query("select m from Member m where :q = '' "
            + "or lower(m.email) like lower(concat('%', :q, '%')) "
            + "or lower(m.nickname) like lower(concat('%', :q, '%')) "
            + "order by m.id")
    List<Member> search(@Param("q") String q);
}
