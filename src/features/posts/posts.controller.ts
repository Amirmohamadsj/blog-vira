import { Controller,Body,Post as HttpPost,Req,UseGuards, Inject, Get, Put, Delete, Param,ParseIntPipe, Patch } from '@nestjs/common';
import type { Request } from 'express';

import { PostsService } from './posts.service.js';
import { CreatePostModels } from '../../core/models/post-models/create-post.models.js';
import { UpdatePostModels } from '../../core/models/post-models/update-post.models.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import { AuthTokenPayload } from '../../core/types/auth-token-payload.type.js';
import { Query } from '@nestjs/common';
import { QueryPostsModels } from '../../core/models/post-models/query-posts.models.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import {ApiTags,ApiOperation,ApiBearerAuth,ApiParam,ApiQuery,ApiBody,ApiResponse,ApiOkResponse} from '@nestjs/swagger';
import { Post } from '../../core/entities/post.entity.js';

type AuthenticatedRequest = Request & {
  user: AuthTokenPayload;
};

@ApiTags('Posts')
@Controller('posts')
export class PostsController {

    @Inject(PostsService)
    private readonly postService! : PostsService;


    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Create a post',
        description: 'Creates a new post for the authenticated user.',
    })
    @ApiBody({ type: CreatePostModels })
    @ApiResponse({ status: 201, description: 'Post created successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid input data.' })
    @ApiResponse({ status: 401, description: 'Unauthorized.' })
    @UseGuards(AuthGuard)
    @HttpPost()
    async createPost(
        @Body() createPostModels : CreatePostModels,
        @Req() request:AuthenticatedRequest,
    ){
        return this.postService.createPost(
            createPostModels,
            request.user.sub,
        );
    }


    @ApiOperation({
        summary: 'Get all published posts',
        description: 'Retrieves published posts with search, filtering and sorting options.',
    })
    @ApiQuery({
        name: 'skip',
        required: false,
        type: Number,
        example: 0,
        description: 'Number of posts to skip for infinite scrolling',
    })
    @ApiResponse({ status: 200, description: 'Posts retrieved successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
    @Get()
    async getPosts(@Query() query : QueryPostsModels) {
      return this.postService.getPosts(query);
    }


    @Get('top-authors')
    @ApiOperation({
        summary: 'Get top authors',
        description:
            'Returns the top four authors based on the number of published posts. Authors without published posts are excluded.',
    })
    @ApiOkResponse({
        description: 'Top authors retrieved successfully.',
        schema: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    id: {
                        type: 'number',
                        example: 12,
                    },
                    username: {
                        type: 'string',
                        example: 'authorA',
                    },
                    avatarMedia: {
                        type: 'object',
                        nullable: true,
                        properties: {
                            id: {
                                type: 'number',
                                example: 3,
                            },
                            filename: {
                                type: 'string',
                                example: 'e98501f1-a44f-48ed-837a-b2b5772888bc',
                            },
                            path: {
                                type: 'string',
                                example: 'media/e98501f1-a44f-48ed-837a-b2b5772888bc',
                            },
                        },
                    },
                    articleCount: {
                        type: 'number',
                        example: 8,
                    },
                    email: {
                        type: 'string',
                        example: 'author@example.com',
                    },
                },
            },
        },
    })
    async getTopAuthors() {
        return this.postService.getTopAuthors();
    }

    @ApiOperation({
        summary: 'Get post by ID',
        description: 'Retrieves a published post by its ID.',
    })
    @ApiParam({ name: 'id', type: Number, example: 1 })
    @ApiResponse({ status: 200, description: 'Post retrieved successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid post ID.' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    @Get(':id')
    async getPost(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.postService.getPost(id);
    }

    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Get all posts for admin',
        description: 'Retrieves all posts, including unpublished posts. Admin access only.',
    })
    @ApiQuery({
        name: 'skip',
        required: false,
        type: Number,
        example: 0,
        description: 'Number of posts to skip for infinite scrolling',
    })
    @ApiResponse({ status: 200, description: 'Posts retrieved successfully.' })
    @ApiResponse({ status: 401, description: 'Unauthorized.' })
    @ApiResponse({ status: 403, description: 'Admin access required.' })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles('admin')
    @Get('admin/all')
    getAllPostsForAdmin(@Query() query : QueryPostsModels) {
        return this.postService.getAllPostsForAdmin(query);
    }


    
    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Get post by ID for admin',
        description: 'Retrieves a post by ID, including unpublished posts. Admin access only.',
    })
    @ApiParam({ name: 'id', type: Number, example: 1 })
    @ApiResponse({ status: 200, description: 'Post retrieved successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid post ID.' })
    @ApiResponse({ status: 401, description: 'Unauthorized.' })
    @ApiResponse({ status: 403, description: 'Admin access required.' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    @UseGuards(AuthGuard, RolesGuard)
    @Roles('admin')
    @Get('admin/:id')
    getPostForAdmin(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.postService.getPostForAdmin(id);
    }

    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Update a post',
        description: 'Updates an existing post. Only the author or an admin can modify it.',
    })
    @ApiParam({ name: 'id', type: Number, example: 1 })
    @ApiBody({ type: UpdatePostModels })
    @ApiResponse({ status: 200, description: 'Post updated successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid input data or post ID.' })
    @ApiResponse({ status: 401, description: 'Unauthorized.' })
    @ApiResponse({ status: 403, description: 'You are not allowed to update this post.' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    @UseGuards(AuthGuard)
    @Patch(':id')
    async updatePost(
        @Param('id', ParseIntPipe) id: number,
        @Body() updatePostModels: UpdatePostModels,
        @Req() request : AuthenticatedRequest,
    ) {
        return this.postService.updatePost(
        id,
        updatePostModels,
        request.user,

        );
    }


    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Delete a post',
        description: 'Deletes an existing post. Only the author or an admin can delete it.',
    })
    @ApiParam({ name: 'id', type: Number, example: 1 })
    @ApiResponse({ status: 200, description: 'Post deleted successfully.' })
    @ApiResponse({ status: 400, description: 'Invalid post ID.' })
    @ApiResponse({ status: 401, description: 'Unauthorized.' })
    @ApiResponse({ status: 403, description: 'You are not allowed to delete this post.' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    @UseGuards(AuthGuard)
    @Delete(':id')
    async deletePost(
        @Param('id', ParseIntPipe) id: number,
        @Req() request:AuthenticatedRequest,
    ) {
        return this.postService.deletePost(id,request.user);
    }


    
}
