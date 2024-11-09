import express, { Request, Response } from 'express';
import admin from 'firebase-admin';
import { UserRoles } from '../constants/UserRoles';

const db = admin.firestore();

const Search = {
    getSearch: async (data: string, database: string, field:string, role?:number) => {
        try {
            const collectionSnapshot = await db.collection(database).get();
            //console.log(`Total documents in collection: ${collectionSnapshot.size}`);
            let snapshot;
            if(role){
                snapshot = await db.collection(database)
                    .where(field, '>=', data)
                    .where(field, '<=', data + '\uf8ff')
                    .where("role", "==", role)
                    .limit(10)
                    .get();
            } else{
                snapshot = await db.collection(database)
                    .where(field, '>=', data)
                    .where(field, '<=', data + '\uf8ff')
                    .limit(10)
                    .get();
            }

            //console.log(`Found ${snapshot.size} matching documents`);

            const results: any[] = [];
            snapshot.forEach(doc => {
                console.log('Document data:', doc.data());
                results.push({ 
                    ...doc.data() 
                });
            });

            if (results.length === 0) {
                console.log('No exact matches found, trying broader search...');
                const broadSnapshot = await db.collection(database)
                    .orderBy('title')
                    .startAt(data)
                    .endAt(data + '\uf8ff')
                    .limit(10)
                    .get();

                broadSnapshot.forEach(doc => {
                    results.push({ 
                        ...doc.data() 
                    });
                });
            }

            return results;
        } catch (error) {
            console.error('Search error:', error);
            return "Bir hata var.";
        }
    },

    checkCollectionStructure: async (database: string) => {
        try {
            const snapshot = await db.collection(database)
                .limit(1)
                .get();

            if (!snapshot.empty) {
                const sampleDoc = snapshot.docs[0];
                console.log('Sample document structure:', {
                    id: sampleDoc.id,
                    data: sampleDoc.data(),
                    fields: Object.keys(sampleDoc.data())
                });
            } else {
                console.log('Collection is empty');
            }
        } catch (error) {
            console.error('Error checking collection:', error);
        }
    }
};

export default Search;