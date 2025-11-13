package com.todo.repository;

import com.todo.model.Todo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TodoRepository extends JpaRepository<Todo, Long> {
    
    // Custom query methods can be added here if needed
    // For example, to find todos by priority:
    List<Todo> findByPriority(Integer priority);
    
    // To find todos containing specific text in task:
    List<Todo> findByTaskContainingIgnoreCase(String task);
}