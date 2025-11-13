import {Component, Input, OnInit} from '@angular/core';
import {Todo, TodoService} from "../todo.service";
import {Observable} from 'rxjs';

@Component({
  selector: 'app-todo-item',
  template: `
      <div class="todo-item" 
           [class.deleting]="isDeleting$ | async"
           [class.error]="error$ | async"
           (click)="onDelete()">
        <div class="task-indicator">
          {{ item.task }}
          <span *ngIf="isDeleting$ | async" class="loading-text"> (Deleting...)</span>
          <span *ngIf="error$ | async" class="error-text"> - {{ error$ | async }}</span>
        </div>
        <div class="priority-indicator" [style.background-color]="color">
          {{ item.priority }}
        </div>
        <div *ngIf="isDeleting$ | async" class="loading-spinner">⏳</div>
      </div>
  `,
  styleUrls: ['todo-item.component.scss']
})
export class TodoItemComponent implements OnInit {

  @Input() item!: Todo;
  
  isDeleting$: Observable<boolean>;
  error$: Observable<string | undefined>;

  constructor(private todoService: TodoService) {
    this.isDeleting$ = new Observable();
    this.error$ = new Observable();
  }

  ngOnInit(): void {
    this.isDeleting$ = this.todoService.isDeleting(this.item.id);
    this.error$ = this.todoService.getError(this.item.id);
  }

  onDelete(): void {
    this.todoService.deleteItem(this.item.id);
  }

  get color() {
    switch (this.item.priority) {
      case 1:
        return 'green';
      case 2:
        return 'yellow';
      case 3:
        return 'red';
    }
  }
}
