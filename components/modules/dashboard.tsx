"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { GraduationCap, PlusCircle, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { defaultStudent } from "@/lib/defaults";
import { api } from "@/lib/client-api";
import { StudentProfileInput } from "@/types/academic";
import { User } from "next-auth";

interface StudentCard {
  id: string;
  firstName: string;
  lastName: string;
  grade: number;
  graduationYear: number;
  intendedMajors: string[];
  updatedAt: string;
}

interface DashboardResponse {
  students: StudentCard[];
}

interface DashboardProps {
  user: User;
}

export function Dashboard({ user }: DashboardProps) {
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<StudentCard[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<StudentProfileInput>(defaultStudent());
  const [saving, setSaving] = useState(false);

  // We assume the user.email corresponds to the ParentAccount email.
  // Ideally, user.id should be the ParentAccount id, but NextAuth User id might differ or be the same depending on adapter.
  // For credentials provider without adapter, we pass the user object returned from authorize.
  // In our auth.ts, we return the Prisma `user` object, so `user.id` should be correct (ParentAccount.id).

  const parentId = user.id;

  function getErrorMessage(cause: unknown, fallback: string) {
    if (cause instanceof Error && cause.message) {
      return cause.message;
    }
    return fallback;
  }

  async function loadStudents() {
    if (!parentId) return;

    setLoading(true);
    try {
      const data = await api<DashboardResponse>(`/api/students?parentId=${parentId}`);
      setStudents(data.students);
      setError(null);
    } catch (cause) {
      setStudents([]);
      setError(getErrorMessage(cause, "Unable to load students."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStudents();
  }, [parentId]);

  async function createStudent() {
    if (!parentId || !form.firstName.trim() || !form.lastName.trim()) {
      return;
    }

    setSaving(true);
    try {
      await api("/api/students", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          parentId: parentId,
          intendedMajors: form.intendedMajors.filter(Boolean)
        })
      });
      setForm(defaultStudent());
      await loadStudents();
      setError(null);
    } catch (cause) {
      setError(getErrorMessage(cause, "Unable to create student profile."));
    } finally {
      setSaving(false);
    }
  }

  const stats = useMemo(() => {
    const gradSoon = students.filter((s) => s.graduationYear <= new Date().getFullYear() + 2).length;
    return { total: students.length, gradSoon };
  }, [students]);

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        {error ? (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">We hit a loading issue</CardTitle>
              <CardDescription className="text-destructive">{error}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onClick={() => {
                  setError(null);
                  void loadStudents();
                }}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : null}
        <section className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Welcome, {user.name}</CardTitle>
              <CardDescription>
                {user.email}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Manage your students and their academic plans from this dashboard.
              </p>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-2xl">Vectora - Academic Optimizer</CardTitle>
              <CardDescription>Manage student strategy across academics, activities, testing, and admissions simulations.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Badge variant="secondary" className="gap-1"><Users className="h-3.5 w-3.5" /> {stats.total} students</Badge>
              <Badge variant="secondary" className="gap-1"><GraduationCap className="h-3.5 w-3.5" /> {stats.gradSoon} graduating soon</Badge>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Add Student</CardTitle>
              <CardDescription>Create a student profile.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" value={form.firstName} onChange={(e) => setForm((s) => ({ ...s, firstName: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input id="lastName" value={form.lastName} onChange={(e) => setForm((s) => ({ ...s, lastName: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="grade">Grade</Label>
                  <Input
                    id="grade"
                    type="number"
                    min={6}
                    max={12}
                    value={form.grade}
                    onChange={(e) => setForm((s) => ({ ...s, grade: Number(e.target.value || 9) }))}
                  />
                </div>
                <div>
                  <Label htmlFor="gradYear">Grad Year</Label>
                  <Input
                    id="gradYear"
                    type="number"
                    min={2026}
                    max={2040}
                    value={form.graduationYear}
                    onChange={(e) => setForm((s) => ({ ...s, graduationYear: Number(e.target.value || s.graduationYear) }))}
                  />
                </div>
              </div>
              <Button className="w-full md:w-auto" disabled={saving || !parentId} onClick={createStudent}>
                <PlusCircle className="mr-2 h-4 w-4" /> {saving ? "Creating..." : "Create Student"}
              </Button>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Students</CardTitle>
            <CardDescription>Select a student to open their full planning workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading students...</p>
            ) : students.length === 0 ? (
              <p className="text-sm text-muted-foreground">No students found.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {students.map((student) => (
                  <Link key={student.id} href={`/student/${student.id}`}>
                    <Card className="border-accent transition-transform hover:-translate-y-0.5">
                      <CardHeader>
                        <CardTitle>{student.firstName} {student.lastName}</CardTitle>
                        <CardDescription>Grade {student.grade} • Class of {student.graduationYear}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2 text-sm text-muted-foreground">
                        <p>Majors: {student.intendedMajors.join(", ") || "Not set"}</p>
                        <p>Updated {new Date(student.updatedAt).toLocaleDateString()}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
