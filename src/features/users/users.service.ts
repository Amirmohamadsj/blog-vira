import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../core/entities/user.entity.js';
import { Repository } from 'typeorm';
import { CreateUserModels } from '../../core/models/user-models/create-user.models.js';
import bcrypt from "bcrypt"
import { UpdateUserModels } from '../../core/models/user-models/update-user.models.js';
import { UserRole } from '../../core/enums/user-role.enum.js';

@Injectable()
export class UsersService {

    @InjectRepository(User)
    private readonly userRepository! : Repository<User>

    async getUsers(){
        const user = await this.userRepository.find({
            relations : {
                avatarMedia : true
            }
        })

        return user
    }

    async getUser(id : number){
        const user = await this.userRepository.findOne({
            where : { id },
            relations : {
                avatarMedia : true,
            },
        })

        if(!user){
            throw new NotFoundException('User not found');
        }

        const { avatarMedia, password, ...safeUser } = user;

        return user
    }


    async createUser(creaeteUserModels : CreateUserModels){
        const user = await this.userRepository.findOne({
            where : {email : creaeteUserModels.email}
        });

        if(user){
            throw new ConflictException('Email already exists')
        }

        const hashedPassword = await bcrypt.hash(creaeteUserModels.password,10)

        const newuser = {
            ...creaeteUserModels,
            password : hashedPassword
        }

        const savedUser = await this.userRepository.save(newuser)

        const {password , ...safeUser} = savedUser;

        return safeUser
    }

    async updateUser(
        id: number,
        updateUserModels: UpdateUserModels,
        requesterId: number,
        requesterRole: 'user' | 'admin',
        ) {
        if (requesterRole !== 'admin' && requesterId !== id) {
            throw new ForbiddenException(
            'You can only update your own profile',
            );
        }

        const user = await this.userRepository.findOne({
            where: { id },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        if (updateUserModels.email && updateUserModels.email !== user.email) {
            const existingUser = await this.userRepository.findOne({
                where: { email: updateUserModels.email },
            });

            if (existingUser) {
                throw new ConflictException('Email already exists');
            }
        }
        const updateData = { ...updateUserModels };


        if (updateData.password) {
            updateData.password = await bcrypt.hash(updateData.password, 10);
        }

        await this.userRepository.update(id, updateData);


        const updatedUser = await this.userRepository.findOne({
            where: { id },
            relations : {
                avatarMedia : true
            }
        });
        
        if (!updatedUser) {
            throw new NotFoundException('User not found');
        }


        return updatedUser;
    }


    
    async deleteUser(id: number, requesterId: number) {
        const user = await this.userRepository.findOne({
            where: { id },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        if (user.id === requesterId) {
            throw new ForbiddenException(
            'You cannot delete your own account from admin management',
            );
        }

        await this.userRepository.delete(id);

        return {
            message: 'User deleted successfully',
            id: user.id,
        };
    }



    async getByUserEmail(email:string){
        const user = await this.userRepository.findOne({
            where : {email}
        })


        if(!user){
            throw new NotFoundException('User not found');
        }

        return user
    }


    async getUserForAuth(email : string){
        return this.userRepository
        .createQueryBuilder('user')
        .addSelect('user.password')
        .where('user.email = :email' , {email})
        .getOne();
    }


    async getUserForPasswordChange(id: number) {
        return this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.password')
            .where('user.id = :id', { id })
            .getOne();
    }

    async updatePassword(id: number, hashedPassword: string) {
        await this.userRepository.update(id, {
            password: hashedPassword,
        });
    }

}
