import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  CheckCircle2,
  Circle,
  Minus,
  Plus,
  Target,
  Trash2,
} from "lucide-react-native";
import { useKairos } from "../context/KairosContext";
import { FONTS } from "../theme/typography";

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
            Est. Sessions:
          </Text>
          <View style={styles.stepper}>
            <Pressable
              style={[
                styles.stepBtn,
                { backgroundColor: palette.card, borderColor: palette.border },
              ]}
              onPress={() => setEstimate((e) => Math.max(1, e - 1))}
            >
              <Minus size={14} color={palette.text} />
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
              <Plus size={14} color={palette.text} />
            </Pressable>
          </View>

          <Pressable
            style={[styles.addBtn, { backgroundColor: palette.accent }]}
            onPress={handleAdd}
          >
            <Plus size={14} color={palette.accentText} />
            <Text style={[styles.addBtnText, { color: palette.accentText }]}>
              Add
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
            No active tasks. Add one above and tap it to link with your timer.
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
                  <Circle size={20} color={palette.muted} />
                </Pressable>

                <Pressable
                  style={{ flex: 1 }}
                  onPress={() => setActiveTask(isSelected ? null : task.id)}
                >
                  <Text style={[styles.taskTitle, { color: palette.text }]}>
                    {task.title}
                  </Text>
                  <View style={styles.metaRow}>
                    {isSelected ? (
                      <Target size={11} color={palette.accent} />
                    ) : null}
                    <Text
                      style={[
                        styles.taskMeta,
                        { color: isSelected ? palette.accent : palette.muted },
                      ]}
                    >
                      {task.completedPomodoros}/{task.estimatedPomodoros}{" "}
                      sessions
                      {isSelected ? " · Focused now" : " · Tap to focus"}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  style={styles.deleteBtn}
                  onPress={() => deleteTask(task.id)}
                >
                  <Trash2 size={15} color={palette.muted} />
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
                  opacity: 0.62,
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                },
              ]}
            >
              <Pressable
                style={styles.checkbox}
                onPress={() => toggleTaskComplete(task.id)}
              >
                <CheckCircle2 size={20} color="#7ea386" />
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
                <Trash2 size={15} color={palette.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 14,
  },
  panel: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 12 },
  panelTitle: { fontSize: 15, fontFamily: FONTS.bold },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: FONTS.medium,
  },
  estimateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  estimateLabel: { fontSize: 13, fontFamily: FONTS.semiBold },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    fontSize: 15,
    fontFamily: FONTS.bold,
    minWidth: 20,
    textAlign: "center",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addBtnText: { fontSize: 13, fontFamily: FONTS.bold },
  emptyText: { fontSize: 13, fontFamily: FONTS.regular },
  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  taskTitle: { fontSize: 14, fontFamily: FONTS.semiBold },
  completedTitle: { textDecorationLine: "line-through" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  taskMeta: { fontSize: 11, fontFamily: FONTS.medium },
  deleteBtn: { padding: 6 },
});
