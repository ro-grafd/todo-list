import {Component, OnInit} from '@angular/core';
import {Todo, TodoService} from "./todo.service";
import {Observable} from "rxjs";
import { BehaviorSubject, combineLatest } from 'rxjs';
import { map, debounceTime, distinctUntilChanged } from 'rxjs/operators';


@Component({
  selector: 'app-root',
  template: `
    <div class="title">
      <h1>
        A list of TODOs
      </h1>
    </div>
    <div class="list">
      <label for="search">Search...</label>
      <input id="search" type="text" (input)="onSearchChange($event)" placeholder="Search tasks...">
      <app-progress-bar *ngIf="isLoading"></app-progress-bar>
      <app-todo-item *ngFor="let todo of filteredTodos$ | async" [item]="todo"></app-todo-item>
    </div>
  `,
  styleUrls: ['app.component.scss']
})
export class AppComponent implements OnInit{

  readonly todos$: Observable<Todo[]>;
  // FRONTEND 1st
  // Initial Condition as for the intial fetch call we need the 
  // progress bar, so......
  isLoading = true;

  // FRONTED 2nd
  searchTerm$ = new BehaviorSubject<string>('');
  filteredTodos$: Observable<Todo[]>;
  constructor(todoService: TodoService) {
    this.todos$ = todoService.getAll();
    this.filteredTodos$ = combineLatest([
      this.todos$,
      this.searchTerm$.pipe(debounceTime(300), distinctUntilChanged())
    ]).pipe(
      map(([todos, searchTerm]) =>
          todos.filter(todo =>
          todo.task.toLowerCase().includes(searchTerm.toLowerCase())
        ))
    );
  }

  // Here we are setting it to false after 2000ms/2s so that it doesn't renders
  // Conditional if ()
  ngOnInit(){
    setTimeout(() => {
      this.isLoading = false;
    }, 2000);
  }
  onSearchChange(event: any) {
    this.searchTerm$.next(event.target.value);
  }
}
