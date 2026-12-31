package com.readynestcorp.repository;

import com.readynestcorp.entity.Team;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TeamRepository extends JpaRepository<Team, Long> {
    boolean existsByNameIgnoreCase(String name);
    List<Team> findByManagerId(Long managerId);

    @Query("SELECT DISTINCT t FROM Team t LEFT JOIN t.members m WHERE t.manager.id = :userId OR m.id = :userId")
    List<Team> findByManagerIdOrMemberId(@Param("userId") Long userId);

    @Query("SELECT CASE WHEN COUNT(t) > 0 THEN true ELSE false END FROM Team t JOIN t.members m WHERE t.manager.id = :managerId AND m.id = :memberId")
    boolean isUserInManagersTeam(@Param("managerId") Long managerId, @Param("memberId") Long memberId);
}

