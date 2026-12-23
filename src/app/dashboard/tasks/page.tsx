// src/app/dashboard/tasks/page.tsx
"use client";

import { useState } from "react";
import {
  ListChecks,
  Users,
  ClipboardText as ClipboardList,
  UserSquare as UserSquare2,
} from "@phosphor-icons/react/ssr";
import { useTasksList } from "@/hooks/tasks/useTasksList";
import type { Task } from "@/lib/types";
import TaskProfileModal from "@/components/tasks/TaskProfileModal";
import TasksTab from "@/components/tasks/TasksTab";
import AssignedToTab from "@/components/tasks/AssignedTo";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import MobileFloatingSegment from "@/components/ui/MobileFloatingSegment";
import { useSetPageHeader } from "@/context/page-header-context";

const TABS = [
  { id: "tasks", label: "Tasks", icon: ListChecks },
  { id: "assigned-to", label: "Assigned To", icon: Users },
];

export default function TasksPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const {
    loading,
    activeTab,
    setActiveTab,
    search,
    setSearch,
    priorityFilter,
    setPriorityFilter,
    categoryFilter,
    setCategoryFilter,
    selectedUserId,
    setSelectedUserId,
    currentPage,
    setCurrentPage,
    pageSize,
    filteredTasks,
    paginatedTasks,
    totalPages,
    metrics,
    users,
    openDropdownId,
    dropdownPos,
    handleToggleDropdown,
    handleAssign,
    handleClaim,
    handleStatusChange,
    handleReopen,
    handleArchive,
    refetch,
  } = useTasksList();

  const handleOpenNewTask = () => {
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const currentTabInfo = {
    tasks: {
      title: "Task Management",
      description: "Track, assign, and monitor operational tasks across your team.",
      icon: <ClipboardList size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
    "assigned-to": {
      title: "Assigned To",
      description: "View and manage tasks by team member and workload distribution.",
      icon: <UserSquare2 size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
  }[activeTab as "tasks" | "assigned-to"];

  // Phones: the top bar carries the title, a floating switch the tab.
  useSetPageHeader(currentTabInfo.title, currentTabInfo.description);
  const otherTab = TABS.find((t) => t.id !== activeTab) ?? TABS[0];

  return (
    <div className="space-y-6">
      {/* Header & Premium Tab Switcher */}
      <div className="hidden sm:flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex">{currentTabInfo.icon}</span>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-ink)] tracking-tight">
              {currentTabInfo.title}
            </h1>
          </div>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--color-ink-muted)] mt-1">
            {currentTabInfo.description}
          </p>
        </div>

        <PremiumTabSwitcher
          tabs={TABS}
          activeTab={activeTab}
          onTabChange={(tabId) => setActiveTab(tabId as typeof activeTab)}
        />
      </div>

      {/* Main Content Card */}
      {/* Card from md up; on phones each tab draws its own pinned bar and card. */}
      <div className="md:bg-[var(--color-surface)] md:rounded-ui md:border md:border-[var(--color-surface-border)] md:shadow-[var(--shadow-card)] md:overflow-hidden animate-in fade-in duration-300">
        {activeTab === "tasks" && (
          <TasksTab
            tasks={paginatedTasks}
            users={users}
            loading={loading}
            metrics={metrics}
            search={search}
            setSearch={setSearch}
            priorityFilter={priorityFilter}
            setPriorityFilter={setPriorityFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            pageSize={pageSize}
            totalPages={totalPages}
            filteredTasks={filteredTasks}
            openDropdownId={openDropdownId}
            dropdownPos={dropdownPos}
            onToggleDropdown={handleToggleDropdown}
            onAssign={handleAssign}
            onClaim={handleClaim}
            onStatusChange={handleStatusChange}
            onArchive={handleArchive}
            onOpenCreateModal={handleOpenNewTask}
            onEdit={handleEditTask}
          />
        )}

        {activeTab === "assigned-to" && (
          <AssignedToTab
            tasks={paginatedTasks}
            users={users}
            loading={loading}
            metrics={metrics}
            search={search}
            setSearch={setSearch}
            priorityFilter={priorityFilter}
            setPriorityFilter={setPriorityFilter}
            selectedUserId={selectedUserId}
            setSelectedUserId={setSelectedUserId}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            pageSize={pageSize}
            totalPages={totalPages}
            filteredTasks={filteredTasks}
            openDropdownId={openDropdownId}
            dropdownPos={dropdownPos}
            onToggleDropdown={handleToggleDropdown}
            onStatusChange={handleStatusChange}
            onArchive={handleArchive}
            onReopen={handleReopen}
          />
        )}
      </div>

      {/* Task Profile Modal */}
      <TaskProfileModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingTask={editingTask}
        onSaveSuccess={refetch}
      />

      {/* Floating tab switch — phones only, as on Financials */}
      <div data-fab-stack className="lg:hidden fixed right-4 bottom-[108px] z-[65] pointer-events-none">
        <div className="pointer-events-auto">
          <MobileFloatingSegment
            segments={TABS}
            active={activeTab}
            onChange={(id) => setActiveTab(id as typeof activeTab)}
            toggleTarget={otherTab.id}
            triggerIcon={otherTab.icon}
            triggerAriaLabel={`Show ${otherTab.label}`}
          />
        </div>
      </div>
    </div>
  );
}
