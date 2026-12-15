import type { Metadata } from 'next'
import trackerData from '../../../tasks/task-tracker.json'
import { TaskTrackerClient, type TrackerTask } from '@/components/tools/TaskTrackerClient'

export const metadata: Metadata = {
  title: 'Task Tracker | لوحة تنظيم تاسكات دعيدر',
  robots: { index: false, follow: false },
}

export default function TaskTrackerPage() {
  return (
    <TaskTrackerClient
      initialTasks={trackerData.tasks as TrackerTask[]}
      updatedAt={trackerData.updatedAt}
    />
  )
}
