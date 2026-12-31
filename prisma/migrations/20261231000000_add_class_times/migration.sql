-- CreateTable
CREATE TABLE "ClassTime" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "day" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "room" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassTime_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClassTime_subjectId_day_startMinute_key" ON "ClassTime"("subjectId", "day", "startMinute");

-- AddForeignKey
ALTER TABLE "ClassTime" ADD CONSTRAINT "ClassTime_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
