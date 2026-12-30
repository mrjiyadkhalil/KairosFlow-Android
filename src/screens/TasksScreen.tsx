import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useKairos } from "../context/KairosContext";
import { COLORS } from "../theme/colors";

export function TasksScreen() {
  const {
    palette,
    tasks,
    activeTaskId,
    addTask,
    toggleTaskComplete,
    deleteTask,
    setActiveTask,
  } = useKairos();

  const [title, setTitle] = useState("");
  const [estimate, setEstimate] = useState(2);

  const openTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);

  const handleAdd = () => {
    if (!title.trim()) return;
    addTask(title, estimate);
    setTitle("");
    setEstimate(2);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Add New Task */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.panelTitle, { color: palette.text }]}>
          New Study Task
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: palette.inputBg,
              borderColor: palette.border,
              color: palette.text,
            },
          ]}
          placeholder="What do you want to focus on?"
          placeholderTextColor={palette.muted}
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
        />

        <View style={styles.estimateRow}>
          <Text style={[styles.estimateLabel, { color: palette.muted }]}>
            Est. Pomodoros:
          </Text>
          <View style={styles.stepper}>
            <Pressable
              style={[
                styles.stepBtn,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
              onPress={() => setEstimate((e) => Math.max(1, e - 1))}
            >
              <Text style={[styles.stepBtnText, { color: palette.text }]}>
                −
              </Text>
            </Pressable>
            <Text style={[styles.stepVal, { color: palette.text }]}>
              {estimate}
            </Text>
            <Pressable
              style={[
                styles.stepBtn,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
              onPress={() => setEstimate((e) => Math.min(12, e + 1))}
            >
              <Text style={[styles.stepBtnText, { color: palette.text }]}>
                +
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={[styles.addBtn, { backgroundColor: palette.accent }]}
            onPress={handleAdd}
          >
            <Text style={[styles.addBtnText, { color: palette.accentText }]}>
              Add Task
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Open Tasks */}
      <View
        style={[
          styles.panel,
          { backgroundColor: palette.panel, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.panelTitle, { color: palette.text }]}>
          Active Tasks ({openTasks.length})
        </Text>
        {openTasks.length === 0 ? (
          <Text style={[styles.emptyText, { color: palette.muted }]}>
            No active tasks. Add one above and link it to your Pomodoro timer.
          </Text>
        ) : (
          openTasks.map((task) => {
            const isSelected = activeTaskId === task.id;
            return (
              <View
                key={task.id}
                style={[
                  styles.taskCard,
                  {
                    backgroundColor: isSelected
                      ? palette.accentSoft
                      : palette.card,
                    borderColor: isSelected ? palette.accent : palette.border,
                  },
                ]}
              >
                <Pressable
                  style={styles.checkbox}
                  onPress={() => toggleTaskComplete(task.id)}
                >
                  <Text style={[styles.checkboxText, { color: palette.muted }]}>
                    ○
                  </Text>
                </Pressable>

                <Pressable
                  style={{ flex: 1 }}
                  onPress={() => setActiveTask(isSelected ? null : task.id)}
                >
                  <Text style={[styles.taskTitle, { color: palette.text }]}>
                    {task.title}
                  </Text>
                  <Text style={[styles.taskMeta, { color: palette.muted }]}>
                    {task.completedPomodoros}/{task.estimatedPomodoros} sessions
                    {isSelected ? " · Focused now" : " · Tap to focus"}
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.deleteBtn}
                  onPress={() => deleteTask(task.id)}
                >
                  <Text style={[styles.deleteText, { color: palette.muted }]}>
                    ✕
                  </Text>
                </Pressable>
              </View>
            );
          })
        )}
      </View>

      {/* Completed Tasks */}
      {completedTasks.length > 0 ? (
        <View
          style={[
            styles.panel,
            { backgroundColor: palette.panel, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.panelTitle, { color: palette.text }]}>
            Completed ({completedTasks.length})
          </Text>
          {completedTasks.map((task) => (
            <View
              key={task.id}
              style={[
                styles.taskCard,
                {
                  opacity: 0.6,
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                },
              ]}
            >
              <Pressable
                style={styles.checkbox}
                onPress={() => toggleTaskComplete(task.id)}
              >
                <Text style={[styles.checkboxText, { color: "#7ea386" }]}>
                  ✓
                </Text>
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.taskTitle,
                    styles.completedTitle,
                    { color: palette.muted },
                  ]}
                >
                  {task.title}
                </Text>
                <Text style={[styles.taskMeta, { color: palette.muted }]}>
                  {task.completedPomodoros}/{task.estimatedPomodoros} sessions
                </Text>
              </View>
              <Pressable
                style={styles.deleteBtn}
                onPress={() => deleteTask(task.id)}
              >
                <Text style={[styles.deleteText, { color: palette.muted }]}>
                  ✕
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgBase,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 16,
  },
  panel: {
    backgroundColor: COLORS.panelBg,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  panelTitle: {
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: "700",
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: COLORS.textMain,
    fontSize: 14,
  },
  estimateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  estimateLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: {
    color: COLORS.textMain,
    fontSize: 16,
    fontWeight: "700",
  },
  stepVal: {
    color: COLORS.textMain,
    fontSize: 15,
    fontWeight: "700",
    minWidth: 20,
    textAlign: "center",
  },
  addBtn: {
    backgroundColor: COLORS.accentWork,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addBtnText: {
    color: COLORS.textInvert,
    fontSize: 13,
    fontWeight: "700",
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 14,
    padding: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxText: {
    fontSize: 20,
    color: COLORS.textMuted,
  },
  taskTitle: {
    color: COLORS.textMain,
    fontSize: 14,
    fontWeight: "600",
  },
  completedTitle: {
    textDecorationLine: "line-through",
    color: COLORS.textMuted,
  },
  taskMeta: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  deleteBtn: {
    padding: 6,
  },
  deleteText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
});
