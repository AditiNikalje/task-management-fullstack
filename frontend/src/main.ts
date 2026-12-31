import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpInterceptorFn } from '@angular/common/http';

const apiUrl = 'http://127.0.0.1:8000/api';
const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('access_token');
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="shell">
      <header><div><p class="eyebrow">WORKSPACE</p><h1>Task board</h1></div>
        <button class="quiet" (click)="logout()" *ngIf="false">Log out</button></header>
      <section class="panel" *ngIf="!token">
        <h2>Sign in</h2>
        <p class="muted">Use your API account to access assigned work.</p>
        <form (ngSubmit)="login()">
          <label>Username<input name="username" [(ngModel)]="username" required></label>
          <label>Password<input name="password" type="password" [(ngModel)]="password" required></label>
          <button [disabled]="busy">Sign in</button>
        </form>
        <p class="error" *ngIf="error">{{error}}</p>
      </section>
      <section *ngIf="token">
        <div class="stats">
          <article><span>Total</span><strong>{{stats.total}}</strong></article>
          <article><span>To do</span><strong>{{stats.todo}}</strong></article>
          <article><span>In progress</span><strong>{{stats.in_progress}}</strong></article>
          <article><span>Done</span><strong>{{stats.done}}</strong></article>
        </div>
        <div class="toolbar"><input aria-label="Search tasks" placeholder="Search tasks…" [(ngModel)]="search" (input)="loadTasks()">
          <select aria-label="Filter by status" [(ngModel)]="status" (change)="loadTasks()">
            <option value="">All statuses</option><option value="TODO">To do</option>
            <option value="IN_PROGRESS">In progress</option><option value="DONE">Done</option>
          </select>
          <button class="quiet" (click)="logout()">Log out</button></div>
        <p class="error" *ngIf="error">{{error}}</p>
        <div class="task" *ngFor="let task of tasks">
          <div><span class="pill">{{task.priority}}</span><h3>{{task.title}}</h3>
            <p class="muted">{{task.description || 'No description'}}</p>
            <small>Assigned to {{task.assignee_name || task.assignee}} · Due {{task.due_date || 'Not set'}}</small></div>
          <select [ngModel]="task.status" (ngModelChange)="changeStatus(task, $event)" aria-label="Task status">
            <option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="DONE">Done</option>
          </select>
        </div>
        <p class="muted" *ngIf="!tasks.length">No tasks found.</p>
      </section>
    </main>
  `,
})
class AppComponent {
  private http = inject((class { }) as never);
  username = ''; password = ''; token = localStorage.getItem('access_token') || '';
  busy = false; error = ''; search = ''; status = '';
  tasks: any[] = []; stats = {total:0,todo:0,in_progress:0,done:0};
  constructor() { if (this.token) this.loadTasks(); }
  login() { this.error = 'Login API wiring is being completed in the next frontend iteration.'; }
  logout() { localStorage.removeItem('access_token'); this.token = ''; this.tasks = []; }
  loadTasks() { /* API integration is completed in the next frontend iteration. */ }
  changeStatus(task: any, status: string) { task.status = status; }
}

bootstrapApplication(AppComponent, {providers:[provideHttpClient(withInterceptors([authInterceptor]))]})
  .catch(err => console.error(err));
